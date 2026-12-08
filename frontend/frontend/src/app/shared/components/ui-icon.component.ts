import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type IconName =
  | 'dashboard' | 'briefcase' | 'bookmark' | 'users' | 'building' | 'bell' | 'file'
  | 'chart' | 'search' | 'plus' | 'check' | 'close' | 'arrow' | 'logout' | 'settings'
  | 'edit' | 'trash' | 'eye' | 'eye-off' | 'download' | 'upload' | 'mail' | 'calendar' | 'location'
  | 'clock' | 'filter' | 'star' | 'shield' | 'chevron-left' | 'chevron-right' | 'spark';

const PATHS: Record<IconName, string> = {
  dashboard: 'M4 13h6V4H4v9Zm0 7h6v-5H4v5Zm10 0h6v-9h-6v9Zm0-16v5h6V4h-6Z',
  briefcase: 'M4 8h16v12H4V8Zm5-4h6l2 4H7l2-4Zm-1 8h8',
  bookmark: 'M6 4h12v17l-6-4-6 4V4Z',
  users: 'M16 20v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2m17 0v-2a4 4 0 0 0-3-3.87M12 10a4 4 0 1 0-8 0 4 4 0 0 0 8 0Zm9 10v-2a4 4 0 0 0-3-3.87',
  building: 'M4 21V5l8-3 8 3v16M9 21v-4h6v4M8 9h.01M12 9h.01M16 9h.01M8 13h.01M12 13h.01M16 13h.01',
  bell: 'M18 15v-5a6 6 0 0 0-12 0v5l-2 3h16l-2-3Zm-8 6h4',
  file: 'M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Zm0 0v5h5M9 13h6M9 17h6',
  chart: 'M4 20V10m6 10V4m6 16v-7m4 7H2',
  search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm10 2-4.35-4.35',
  plus: 'M12 5v14M5 12h14',
  check: 'm5 12 4 4L19 6',
  close: 'M6 6l12 12M18 6 6 18',
  arrow: 'M5 12h14m-6-6 6 6-6 6',
  logout: 'M10 4H5v16h5m4-4 4-4-4-4m4 4H9',
  settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm8-3a8 8 0 0 0-.14-1.5l2-1.5-2-3.5-2.4 1a8 8 0 0 0-2.6-1.5L14.5 2h-5l-.36 3.5A8 8 0 0 0 6.54 7l-2.4-1-2 3.5 2 1.5A8 8 0 0 0 4 12c0 .5.05 1 .14 1.5l-2 1.5 2 3.5 2.4-1a8 8 0 0 0 2.6 1.5l.36 3.5h5l.36-3.5a8 8 0 0 0 2.6-1.5l2.4 1 2-3.5-2-1.5c.09-.5.14-1 .14-1.5Z',
  edit: 'm4 20 4-.8 11-11-3.2-3.2L4.8 16 4 20Zm11-15 3.2 3.2',
  trash: 'M4 7h16M9 7V4h6v3m-9 0 1 14h10l1-14M10 11v6m4-6v6',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
  'eye-off': 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM3 3l18 18',
  download: 'M12 3v12m-5-5 5 5 5-5M4 20h16',
  upload: 'M12 16V4m-5 5 5-5 5 5M4 20h16',
  mail: 'M3 6h18v12H3V6Zm0 0 9 7 9-7',
  calendar: 'M4 6h16v15H4V6Zm4-3v6m8-6v6M4 11h16',
  location: 'M12 22s7-6.5 7-12a7 7 0 1 0-14 0c0 5.5 7 12 7 12Zm0-9a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-13v5l3 2',
  filter: 'M4 5h16l-6 7v6l-4 2v-8L4 5Z',
  star: 'm12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.8-5.4 2.8 1-6.1L3.2 9.4l6.1-.9L12 3Z',
  shield: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z',
  'chevron-left': 'm15 18-6-6 6-6',
  'chevron-right': 'm9 18 6-6-6-6',
  spark: 'M12 2v6m0 8v6M2 12h6m8 0h6M5 5l4 4m6 6 4 4M19 5l-4 4m-6 6-4 4',
};

@Component({
  selector: 'app-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg
      [attr.width]="size()"
      [attr.height]="size()"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.7"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path [attr.d]="paths[name()]" />
    </svg>
  `,
  styles: [
    `
      :host {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        line-height: 0;
      }
    `,
  ],
})
export class UiIconComponent {
  readonly name = input.required<IconName>();
  readonly size = input(18);
  readonly paths = PATHS;
}
