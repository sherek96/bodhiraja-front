export const formatDecimal = (value, decimals = 2, fallback = "—") =>
  value === null || value === undefined ? fallback : Number(value).toFixed(decimals);

export const formatPersonName = (person, fallback = "—") => {
  if (!person?.fullName) return fallback;
  return `${person.title ? `${person.title}. ` : ""}${person.fullName}`;
};

export const todayIso = () => {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};
