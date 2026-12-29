const MAX_BYTES = 1024 * 1024;

/** Reads a text file (UTF-8, or Windows-1251 from old editors). Throws an Error with a message for the user. */
export async function readTextFile(file: File): Promise<string> {
  if (file.size > MAX_BYTES) throw new Error('Файл завеликий: максимум 1 МБ.');
  let data: ArrayBuffer;
  try {
    data = await file.arrayBuffer();
  } catch {
    throw new Error('Не вдалося прочитати файл. Спробуй ще раз.');
  }
  let text: string;
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(data);
  } catch {
    text = new TextDecoder('windows-1251').decode(data);
  }
  if (text.includes('\u0000')) throw new Error('Це не текстовий файл. Обери .md або .txt.');
  text = text.replace(/\r\n?/g, '\n').trim();
  if (!text) throw new Error('Файл порожній.');
  return text;
}
