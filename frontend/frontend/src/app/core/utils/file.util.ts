import { HttpResponse } from '@angular/common/http';

/** Extracts a filename from Content-Disposition and triggers a browser download for an authenticated blob. */
export function saveBlobResponse(response: HttpResponse<Blob>, fallbackName = 'download'): void {
  const disposition = response.headers.get('content-disposition') ?? '';
  const utf8 = /filename\*=UTF-8''([^;]+)/i.exec(disposition)?.[1];
  const plain = /filename="?([^";]+)"?/i.exec(disposition)?.[1];
  let filename = fallbackName;
  try {
    filename = decodeURIComponent(utf8 ?? plain ?? fallbackName);
  } catch {
    filename = plain ?? fallbackName;
  }

  const blob = response.body ?? new Blob();
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}
