export const REGEX_PATTERNS = {
  OLD_NIC: /^\d{9}[vvxxVVXX]$/,
  NEW_NIC: /^\d{12}$/,
  PRIMARY_PHONE: /^07\d{8}$/,
  EMAIL: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
};

/**
 * Reads birthdate and gender from an old or new Sri Lankan NIC.
 */
export const parseSriLankanNic = (nic) => {
  if (!nic) return null;
  const cleanNic = nic.trim();

  let year = 0;
  let dayCode = 0;

  if (REGEX_PATTERNS.OLD_NIC.test(cleanNic)) {
    year = 1900 + parseInt(cleanNic.substring(0, 2), 10);
    dayCode = parseInt(cleanNic.substring(2, 5), 10);
  } else if (REGEX_PATTERNS.NEW_NIC.test(cleanNic)) {
    year = parseInt(cleanNic.substring(0, 4), 10);
    dayCode = parseInt(cleanNic.substring(4, 7), 10);
  } else {
    return null;
  }

  const gender = dayCode > 500 ? "FEMALE" : "MALE";
  const realDayOfYear = dayCode > 500 ? dayCode - 500 : dayCode;

  if (realDayOfYear < 1 || realDayOfYear > 366) return null;

  const birthdate = new Date(year, 0, 1);
  birthdate.setDate(realDayOfYear);

  if (birthdate.getFullYear() !== year) return null;

  return { birthdate, gender };
};

export const calculateCurrentAge = (birthdate) => {
  const today = new Date();
  let age = today.getFullYear() - birthdate.getFullYear();
  const monthDifference = today.getMonth() - birthdate.getMonth();

  if (monthDifference < 0 || (monthDifference === 0 && today.getDate() < birthdate.getDate())) {
    age--;
  }
  return age;
};

const parseDateOnly = (value) => {
  if (!value) return null;
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
};

const requireFields = (data, fields) => Object.fromEntries(
  fields
    .filter((field) => !data[field] || String(data[field]).trim() === "")
    .map((field) => [field, "This field is required."]),
);

export const validateEmployeeForm = (data, isEditMode = false) => {
  const requiredFields = [
    "fullName",
    "nic",
    "dob",
    "title",
    "phonePrimary",
    "email",
    "address",
    "joinDate",
  ];
  if (isEditMode) requiredFields.push("empNo", "status");
  const errors = requireFields(data, requiredFields);

  const targetGrade = typeof data.teacherGrade === "object"
    ? data.teacherGrade?.name
    : data.teacherGrade;
  if (!targetGrade || !String(targetGrade).trim()) {
    errors.teacherGrade = "Select a teacher grade.";
  }
  if (!data.designation || !data.designation.id) {
    errors.designation = "Select a designation.";
  }

  if (data.fullName && !errors.fullName) {
    const nameParts = data.fullName.trim().split(/\s+/);
    if (nameParts.length < 2) {
      errors.fullName = "Full name must contain at least two words.";
    }
  }

  if (data.nic && !errors.nic) {
    const nicMetadata = parseSriLankanNic(data.nic);

    if (!nicMetadata) {
      errors.nic = "Enter a valid Sri Lankan old or new NIC.";
    } else {
      if (nicMetadata.gender === "FEMALE") {
        errors.nic = "This ID belongs to a female. Check the ID again.";
      }

    }
  }

  if (data.dob && !errors.dob) {
    const enteredAge = calculateCurrentAge(new Date(data.dob));
    if (enteredAge < 18 || enteredAge > 60) {
      errors.dob = `Employee must be between 18 and 60 years old. Current age is ${enteredAge}.`;
    }
  }

  if (data.phonePrimary && !errors.phonePrimary) {
    if (!REGEX_PATTERNS.PRIMARY_PHONE.test(data.phonePrimary.trim())) {
      errors.phonePrimary = "Enter a 10-digit mobile number starting with 07.";
    }
  }

  if (data.phoneSecondary && data.phoneSecondary.trim() !== "") {
    if (!REGEX_PATTERNS.PRIMARY_PHONE.test(data.phoneSecondary.trim())) {
      errors.phoneSecondary = "Enter a 10-digit WhatsApp number starting with 07.";
    }
  }

  if (data.email && !errors.email) {
    if (!REGEX_PATTERNS.EMAIL.test(data.email.trim())) {
      errors.email = "Enter a valid email address.";
    }
  }

  if (data.joinDate && !errors.joinDate) {
    const selectedJoinDate = new Date(data.joinDate);
    const today = new Date();
    
    today.setHours(0, 0, 0, 0);
    selectedJoinDate.setHours(0, 0, 0, 0);

    if (selectedJoinDate > today) {
      errors.joinDate = "Appointment date cannot be in the future.";
    } else {
      const maximumPastBoundary = new Date();
      maximumPastBoundary.setHours(0, 0, 0, 0);
      maximumPastBoundary.setFullYear(today.getFullYear() - 42);

      if (selectedJoinDate < maximumPastBoundary) {
        errors.joinDate = `Appointment date cannot be earlier than ${maximumPastBoundary.getFullYear()}.`;
      }
    }

    if (data.dob) {
      const eighteenthBirthday = new Date(data.dob);
      eighteenthBirthday.setFullYear(eighteenthBirthday.getFullYear() + 18);
      if (selectedJoinDate < eighteenthBirthday) {
        errors.joinDate = "Appointment date cannot be before the employee turns 18.";
      }
    }
  }

  return errors;
};

export const validateGuardianForm = (data, isEditMode = false) => {
  const errors = requireFields(data, ["title", "fullName", "nic", "dob", "gender", "phonePrimary", "address"]);
  if (isEditMode && !data.status) errors.status = "This field is required.";
  if (data.fullName && data.fullName.trim().split(/\s+/).length < 2) errors.fullName = "Full name must contain at least two words.";

  const nicData = data.nic ? parseSriLankanNic(data.nic) : null;
  if (data.nic && !nicData) errors.nic = "Enter a valid Sri Lankan old or new NIC.";
  if (nicData) {
    if (data.gender && data.gender !== nicData.gender) errors.gender = `Gender does not match the NIC. Expected ${nicData.gender}.`;
  }
  if (data.dob && calculateCurrentAge(new Date(data.dob)) < 18) errors.dob = "Guardian must be at least 18 years old.";
  if (data.phonePrimary && !REGEX_PATTERNS.PRIMARY_PHONE.test(data.phonePrimary.trim())) errors.phonePrimary = "Primary phone must contain 10 digits and start with 07.";
  if (data.whatsappNumber && !REGEX_PATTERNS.PRIMARY_PHONE.test(data.whatsappNumber.trim())) errors.whatsappNumber = "WhatsApp number must contain 10 digits and start with 07.";
  if (data.email && !REGEX_PATTERNS.EMAIL.test(data.email.trim())) errors.email = "Enter a valid email address.";
  if (data.address && data.address.trim().length < 10) errors.address = "Address must contain at least 10 characters.";
  return errors;
};

export const validateStudentForm = (data, isEditMode = false) => {
  const errors = requireFields(data, ["fullName", "studentType", "dob", "joinDate", "previousSchool"]);
  if (!data.guardian?.id) errors.guardian = "Select an active guardian.";
  if (!data.guardianRelationship) errors.guardianRelationship = "Select the guardian's relationship to this student.";
  if (isEditMode && !data.status) errors.status = "This field is required.";
  if (data.fullName && data.fullName.trim().split(/\s+/).length < 2) errors.fullName = "Full name must contain at least two words.";

  const today = new Date(); today.setHours(0, 0, 0, 0);
  const dob = parseDateOnly(data.dob);
  const joinDate = parseDateOnly(data.joinDate);
  if (dob && dob >= today) errors.dob = "Date of birth must be in the past.";
  if (dob) {
    const age = calculateCurrentAge(dob);
    if (age < 6 || age > 21) errors.dob = `Student must be between 6 and 21 years old. Current age is ${age}.`;
  }
  if (joinDate && joinDate > today) errors.joinDate = "Admission date cannot be in the future.";
  if (dob && joinDate && joinDate < dob) errors.joinDate = "Admission date cannot be before date of birth.";

  if (data.studentType === "MONK") {
    if (!data.ordinationName?.trim()) errors.ordinationName = "Ordination name is required for monk students.";
    if (!data.dateOfOrdination) errors.dateOfOrdination = "Ordination date is required for monk students.";
    if (data.dateOfOrdination) {
      const ordinationDate = parseDateOnly(data.dateOfOrdination);
      if (ordinationDate > today) errors.dateOfOrdination = "Ordination date cannot be in the future.";
      if (dob) {
        const sixthBirthday = new Date(dob);
        sixthBirthday.setFullYear(sixthBirthday.getFullYear() + 6);
        if (ordinationDate < sixthBirthday) errors.dateOfOrdination = "Ordination date cannot be before the student's sixth birthday.";
      }
    }
  }
  return errors;
};
