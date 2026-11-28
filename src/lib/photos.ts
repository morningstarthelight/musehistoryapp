import { Directory, File, Paths } from 'expo-file-system';

/** The camera writes to the cache; copy the photo somewhere iOS will not clear. */
export async function keepPhoto(uri: string) {
  const folder = new Directory(Paths.document, 'photos');
  folder.create({ idempotent: true, intermediates: true });
  await new File(uri).copy(new File(folder, `${Date.now()}.jpg`));
}
