import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { COMPANY_SIZES, CompanySize, CompanyInputDto, humanizeEnum } from '../../core/models/api.models';
import { CompaniesApiService } from '../../core/services/api/companies.api';
import { ToastService } from '../../core/services/toast.service';
import { PageHeaderComponent } from '../../shared/components/ui.components';
import { UiIconComponent } from '../../shared/components/ui-icon.component';

@Component({
  selector: 'app-company-editor',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink, PageHeaderComponent, UiIconComponent],
  template: `
    <app-page-header [title]="isEdit() ? 'Edit company' : 'Register company'" subtitle="Company details are visible to candidates.">
      <a class="btn btn--ghost btn--small" routerLink="/companies"><app-icon name="chevron-left" [size]="15" /> Back to companies</a>
    </app-page-header>

    @if (error()) { <div class="alert alert--error" style="margin-bottom: 1rem">{{ error() }}</div> }

    <form class="panel" [formGroup]="form" (ngSubmit)="submit()">
      <div class="panel__head"><h2>Company profile</h2></div>
      <div class="panel__body stack">
        <div class="form-grid">
          <label class="field form-grid--full">
            <span class="field__label">Company name *</span>
            <input class="input" formControlName="companyName" maxlength="150" />
          </label>
          <label class="field form-grid--full">
            <span class="field__label">Description</span>
            <textarea class="textarea" formControlName="description" maxlength="2000"></textarea>
          </label>
          <label class="field">
            <span class="field__label">Industry</span>
            <input class="input" formControlName="industry" maxlength="100" />
          </label>
          <label class="field">
            <span class="field__label">Location</span>
            <input class="input" formControlName="location" maxlength="150" />
          </label>
          <label class="field">
            <span class="field__label">Company size</span>
            <select class="select" formControlName="companySize">
              <option value="">Not specified</option>
              @for (size of sizes; track size) { <option [value]="size">{{ humanize(size) }}</option> }
            </select>
          </label>
          <label class="field">
            <span class="field__label">Founded year *</span>
            <input class="input" type="number" formControlName="foundedYear" min="1800" max="2100" />
          </label>
          <label class="field">
            <span class="field__label">Website</span>
            <input class="input" type="url" formControlName="website" />
          </label>
          <label class="field">
            <span class="field__label">Contact email</span>
            <input class="input" type="email" formControlName="contactEmail" />
          </label>
          <label class="field">
            <span class="field__label">Contact phone</span>
            <input class="input" formControlName="contactPhone" />
          </label>
        </div>
        <div class="row">
          <button class="btn btn--primary" type="submit" [disabled]="saving()">{{ saving() ? 'Saving…' : isEdit() ? 'Save changes' : 'Register company' }}</button>
          <a class="btn btn--ghost" routerLink="/companies">Cancel</a>
        </div>
      </div>
    </form>
  `,
})
export class CompanyEditorComponent implements OnInit {
  private readonly api = inject(CompaniesApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly toasts = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  readonly sizes = COMPANY_SIZES;
  readonly humanize = humanizeEnum;
  readonly isEdit = signal(false);
  readonly saving = signal(false);
  readonly error = signal('');

  private id = '';

  readonly form = this.fb.group({
    companyName: ['', [Validators.required, Validators.maxLength(150)]],
    description: ['', Validators.maxLength(2000)],
    industry: ['', Validators.maxLength(100)],
    location: ['', Validators.maxLength(150)],
    companySize: ['' as CompanySize | ''],
    foundedYear: [new Date().getFullYear(), [Validators.required, Validators.min(1800), Validators.max(2100)]],
    website: ['', Validators.maxLength(255)],
    contactEmail: ['', [Validators.email, Validators.maxLength(150)]],
    contactPhone: ['', Validators.maxLength(30)],
  });

  ngOnInit(): void {
    this.id = this.route.snapshot.paramMap.get('id') ?? '';
    this.isEdit.set(!!this.id);
    if (this.isEdit()) {
      this.api.getById(this.id).subscribe({
        next: (company) =>
          this.form.patchValue({
            companyName: company.companyName,
            description: company.description ?? '',
            industry: company.industry ?? '',
            location: company.location ?? '',
            companySize: (company.companySize as CompanySize) ?? '',
            foundedYear: company.foundedYear,
            website: company.website ?? '',
            contactEmail: company.contactEmail ?? '',
            contactPhone: company.contactPhone ?? '',
          }),
        error: () => this.error.set('Could not load this company.'),
      });
    }
  }

  submit(): void {
    this.error.set('');
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set('Complete the required fields before saving.');
      return;
    }
    const value = this.form.getRawValue();
    const dto: CompanyInputDto = {
      companyName: value.companyName ?? '',
      description: value.description || null,
      industry: value.industry || null,
      location: value.location || null,
      companySize: value.companySize || null,
      foundedYear: value.foundedYear ?? new Date().getFullYear(),
      website: value.website || null,
      contactEmail: value.contactEmail || null,
      contactPhone: value.contactPhone || null,
    };

    this.saving.set(true);
    const request = this.isEdit() ? this.api.update(this.id, dto) : this.api.create(dto);
    request.subscribe({
      next: (company) => {
        this.saving.set(false);
        this.toasts.success(this.isEdit() ? 'Company updated' : 'Company registered');
        void this.router.navigate(['/companies', company.id]);
      },
      error: () => {
        this.saving.set(false);
        this.error.set('The API rejected these details. Check the name and founded year.');
      },
    });
  }
}
