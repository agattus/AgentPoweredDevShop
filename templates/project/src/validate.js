export function validateRequired(record, fields) {
  return fields.filter((field) => {
    const value = record[field];
    return value === undefined || value === null || String(value).trim() === "";
  });
}
