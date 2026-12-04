import {
    ChangeDetectionStrategy,
    Component,
    computed,
    input,
} from '@angular/core';

export type AppSpinnerSize = 'xs' | 'sm' | 'md' | 'lg';

const SPINNER_SIZES: Record<AppSpinnerSize, string> = {
    xs: 'h-3.5 w-3.5',
    sm: 'h-4 w-4',
    md: 'h-5 w-5',
    lg: 'h-7 w-7',
};

@Component({
    selector: 'app-spinner',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <span
            class="inline-flex items-center justify-center"
            role="status"
            [attr.aria-label]="label()"
        >
            <svg
                [class]="spinnerClasses()"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
            >
                <circle
                    class="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    stroke-width="3"
                />
                <path
                    class="opacity-85"
                    fill="currentColor"
                    d="M4 12a8 8 0 0 1 8-8v3a5 5 0 0 0-5 5H4Z"
                />
            </svg>
            <span class="sr-only">{{ label() }}</span>
        </span>
    `,
})
export class AppSpinnerComponent {
    readonly size = input<AppSpinnerSize>('md');
    readonly label = input<string>('Cargando...');
    readonly customClass = input<string>('');

    protected readonly spinnerClasses = computed(() => {
        const base = 'animate-spin';
        const sizeClass = SPINNER_SIZES[this.size()];
        const extra = this.customClass().trim();
        return extra
            ? `${base} ${sizeClass} ${extra}`
            : `${base} ${sizeClass}`;
    });
}
