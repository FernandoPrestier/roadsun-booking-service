import {
    ChangeDetectionStrategy,
    Component,
    computed,
    input,
} from '@angular/core';

export type AppIconName =
    | 'building'
    | 'car'
    | 'calendar'
    | 'clock'
    | 'wrench'
    | 'check'
    | 'x'
    | 'refresh'
    | 'user'
    | 'logout'
    | 'plus'
    | 'history'
    | 'bell'
    | 'shield';

export type AppIconSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

const SIZE_CLASSES: Record<AppIconSize, string> = {
    xs: 'h-3.5 w-3.5',
    sm: 'h-4 w-4',
    md: 'h-5 w-5',
    lg: 'h-6 w-6',
    xl: 'h-8 w-8',
};

@Component({
    selector: 'app-icon',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <svg
            [class]="svgClasses()"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.75"
            stroke-linecap="round"
            stroke-linejoin="round"
            [attr.aria-label]="ariaLabel() ?? null"
            [attr.aria-hidden]="ariaLabel() ? null : 'true'"
            [attr.role]="ariaLabel() ? 'img' : null"
        >
            @switch (name()) {
                @case ('building') {
                    <path d="M4 21h16" />
                    <path
                        d="M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16"
                    />
                    <path d="M9 7h1m4 0h1" />
                    <path d="M9 11h1m4 0h1" />
                    <path d="M9 15h1m4 0h1" />
                    <path
                        d="M10 21v-3a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v3"
                    />
                }
                @case ('car') {
                    <path
                        d="M5 17H4a1 1 0 0 1-1-1v-3l2-4.8A2 2 0 0 1 6.8 7h10.4a2 2 0 0 1 1.8 1.2L21 13v3a1 1 0 0 1-1 1h-1"
                    />
                    <path d="M9 17h6" />
                    <path d="M3.5 13h17" />
                    <circle cx="7" cy="17" r="2" />
                    <circle cx="17" cy="17" r="2" />
                }
                @case ('calendar') {
                    <rect
                        x="3"
                        y="4"
                        width="18"
                        height="17"
                        rx="2"
                    />
                    <path d="M16 2v4M8 2v4M3 10h18" />
                }
                @case ('clock') {
                    <circle cx="12" cy="12" r="9" />
                    <path d="M12 7v5l3 2" />
                }
                @case ('wrench') {
                    <path
                        d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76Z"
                    />
                }
                @case ('check') {
                    <path d="M5 13l4 4L19 7" />
                }
                @case ('x') {
                    <path d="M6 6l12 12M18 6L6 18" />
                }
                @case ('refresh') {
                    <path
                        d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"
                    />
                    <path d="M3 3v5h5" />
                    <path
                        d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"
                    />
                    <path d="M16 16h5v5" />
                }
                @case ('user') {
                    <circle cx="12" cy="8" r="4" />
                    <path d="M4 20a8 8 0 0 1 16 0" />
                }
                @case ('logout') {
                    <path
                        d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"
                    />
                    <path d="M16 17l5-5-5-5" />
                    <path d="M21 12H9" />
                }
                @case ('plus') {
                    <path d="M12 5v14M5 12h14" />
                }
                @case ('history') {
                    <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                    <path d="M3 3v5h5" />
                    <path d="M12 7v5l3 2" />
                }
                @case ('bell') {
                    <path
                        d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"
                    />
                    <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                }
                @case ('shield') {
                    <path
                        d="M12 3l7 3v5c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6l7-3Z"
                    />
                }
            }
        </svg>
    `,
})
export class AppIconComponent {
    readonly name = input.required<AppIconName>();
    readonly size = input<AppIconSize>('md');
    readonly customClass = input<string>('');
    readonly ariaLabel = input<string | undefined>(undefined);

    protected readonly svgClasses = computed(() => {
        const base = 'inline-block shrink-0';
        const sizeClass = SIZE_CLASSES[this.size()];
        const extra = this.customClass().trim();
        return extra
            ? `${base} ${sizeClass} ${extra}`
            : `${base} ${sizeClass}`;
    });
}
