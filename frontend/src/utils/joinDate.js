export default function joinDate(person) {
  const date = person?.createdAt
    ? new Date(person.createdAt)
    : person?._id
    ? new Date(parseInt(person._id.slice(0, 8), 16) * 1000) // date stored in the MongoDB ID
    : null;

  return date
    ? date.toLocaleDateString("en-GB", { month: "long", year: "numeric" })
    : "";
}