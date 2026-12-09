/** New uploads always use an authenticated account namespace. Legacy URLs stay readable. */
export function avatarUploadPath(userId: string, objectId: string, fileName: string): string {
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!uuid.test(userId) || !uuid.test(objectId)) throw new Error("Identitas unggahan tidak valid.");
  const extension = fileName.split(".").pop()?.toLowerCase() ?? "";
  const suffix = /^[a-z0-9]{1,10}$/.test(extension) ? extension : "bin";
  return `${userId.toLowerCase()}/${objectId.toLowerCase()}.${suffix}`;
}
