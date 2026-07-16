import Alert from "@mui/material/Alert";

export default function FormValidationSummary({ errors }) {
  const count = Object.values(errors || {}).filter(Boolean).length;
  if (!count) return null;

  return (
    <Alert severity="info" variant="outlined" sx={{ mb: 2, py: 0.25 }}>
      Please review {count} highlighted {count === 1 ? "field" : "fields"} before saving.
    </Alert>
  );
}
