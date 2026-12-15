export async function readJson(response: Response) {
  if (!response.ok) throw new Error(String(response.status));
  return response.json();
}
