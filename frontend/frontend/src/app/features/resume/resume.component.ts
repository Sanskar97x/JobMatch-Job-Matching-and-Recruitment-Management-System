import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { ResumeInfoDto } from '../../core/models/api.models';
import { ResumeApiService } from '../../core/services/api/resume.api';
import { ToastService } from '../../core/services/toast.service';
import { saveBlobResponse } from '../../core/utils/file.util';
import { PageHeaderComponent } from '../../shared/components/ui.components';
import { UiIconComponent } from '../../shared/components/ui-icon.component';
import { formatDateTime } from '../../shared/utils/format.util';

@Component({
  selector: 'app-resume',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PageHeaderComponent, UiIconComponent],
  template: `
    <app-page-header title="Resume" subtitle="PDF or DOCX, up to 5 MB. Stored outside wwwroot by the API." />

    <div class="grid grid--split">
      <section class="panel">
        <div class="panel__head"><h2>Upload</h2></div>
        <div class="panel__body stack">
          @if (error()) { <div class="alert alert--error">{{ error() }}</div> }
          <label class="field">
            <span class="field__label">Choose a file</span>
            <input class="input" type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" (change)="onFile($event)" />
            <span class="field__hint">{{ selectedFile()?.name || 'No file selected' }}</span>
          </label>
          <div class="row">
            <button class="btn btn--primary" type="button" [disabled]="!selectedFile() || busy()" (click)="upload()">
              <app-icon name="upload" [size]="16" /> {{ info()?.hasResume ? 'Replace resume' : 'Upload resume' }}
            </button>
            <button class="btn btn--ghost" type="button" [disabled]="!info()?.hasResume || busy()" (click)="download()">
              <app-icon name="download" [size]="16" /> Download
            </button>
            <button class="btn btn--danger" type="button" [disabled]="!info()?.hasResume || busy()" (click)="remove()">
              <app-icon name="trash" [size]="16" /> Delete
            </button>
          </div>
          <p class="field__hint">The controller accepts up to 6 MB per request; the service rejects files over 5 MB.</p>
        </div>
      </section>

      <section class="panel">
        <div class="panel__head"><h2>Current file</h2></div>
        <div class="panel__body">
          @if (info(); as resume) {
            @if (resume.hasResume) {
              <div class="detail-facts">
                <div><span class="muted">File name</span><strong>{{ resume.fileName || '—' }}</strong></div>
                <div><span class="muted">Content type</span><strong>{{ resume.contentType || '—' }}</strong></div>
                <div><span class="muted">Uploaded</span><strong>{{ formatDateTime(resume.uploadedAt) }}</strong></div>
              </div>
            } @else {
              <p class="muted">No resume uploaded. Applications require a resume link until you upload one.</p>
            }
          } @else {
            <p class="muted">Loading resume information…</p>
          }
        </div>
      </section>
    </div>
  `,
})
export class ResumeComponent implements OnInit {
  private readonly api = inject(ResumeApiService);
  private readonly toasts = inject(ToastService);

  readonly info = signal<ResumeInfoDto | null>(null);
  readonly selectedFile = signal<File | null>(null);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly formatDateTime = formatDateTime;

  ngOnInit(): void {
    this.reload();
  }

  onFile(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    this.error.set('');
    if (!file) {
      this.selectedFile.set(null);
      return;
    }
    const name = file.name.toLowerCase();
    if (!name.endsWith('.pdf') && !name.endsWith('.docx')) {
      this.error.set('Only PDF and DOCX files are allowed.');
      this.selectedFile.set(null);
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      this.error.set('The file is larger than 5 MB.');
      this.selectedFile.set(null);
      return;
    }
    this.selectedFile.set(file);
  }

  upload(): void {
    const file = this.selectedFile();
    if (!file) return;
    this.busy.set(true);
    this.error.set('');
    const update = !!this.info()?.hasResume;
    this.api.upload(file, update).subscribe({
      next: (info) => {
        this.busy.set(false);
        this.info.set(info);
        this.selectedFile.set(null);
        this.toasts.success(update ? 'Resume replaced' : 'Resume uploaded');
      },
      error: () => {
        this.busy.set(false);
        this.error.set('The API rejected this file. Check the extension and content.');
      },
    });
  }

  download(): void {
    this.api.downloadMine().subscribe({
      next: (response) => saveBlobResponse(response, this.info()?.fileName || 'resume'),
    });
  }

  remove(): void {
    if (!window.confirm('Delete your uploaded resume?')) return;
    this.api.delete().subscribe(() => {
      this.toasts.success('Resume deleted');
      this.reload();
    });
  }

  private reload(): void {
    this.api.info().subscribe({
      next: (info) => this.info.set(info),
      error: () => this.error.set('Could not load resume information.'),
    });
  }
}
