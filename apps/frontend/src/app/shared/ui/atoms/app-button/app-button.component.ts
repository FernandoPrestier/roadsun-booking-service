import {
    ChangeDetectionStrategy,
    Component,
    computed,
    input,
    output,
} from '@angular/core';
import {
    AppIconComponent,
    type AppIconName,
} from '../app-icon/app-icon.component';
import { AppSpinnerComponent } from '../app-spinner/app-spinner.component';

export type AppButtonVariant =
    | 'primary'
    | 'secondary'
    | 'danger'
    | 'ghost';
export type AppButtonSize = 'sm' | 'md' | 'lg';

const VARIANT_CLASSES: Record<AppButtonVariant, string> = {
    primary:
        'bg-slate-900 text-white shadow-sm hover:bg-slate-800 focus-visible:ring-slate-900 disabled:bg-slate-300 disabled:text-slate-500',
    secondary:
        'border border-slate-300 bg-white text-slate-700 shadow-sm hover:bg-slate-50 focus-visible:ring-slate-400 disabled:bg-slate-100 disabled:text-slate-400',
    danger:
        'bg-rose-600 text-white shadow-sm hover:bg-rose-700 focus-visible:ring-rose-600 disabled:bg-rose-300 disabled:text-rose-100',
    ghost:
        'bg-transparent text-slate-600 hover:bg-slate-100 hover:text-slate-900 focus-visible:ring-slate-400 disabled:text-slate-300 disabled:hover:bg-transparent',
};

const SIZE_CLASSES: Record<AppButtonSize, string> = {
    sm: 'h-8 px-3 text-xs gap-1.5 rounded-lg',
    md: 'h-10 px-4 text-sm gap-2 rounded-lg',
    lg: 'h-11 px-5 text-sm gap-2 rounded-xl',
};

@Component({
    selector: 'app-button',
    standalone: true,
    imports: [AppIconComponent, AppSpinnerComponent],
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        '[class]': "fullWidth() ? 'block w-full' : 'inline-block'",
    },
    template: `
        <button
            [type]="type()"
            [disabled]="isDisabled()"
            [class]="buttonClasses()"
            [attr.aria-busy]="loading() ? 'true' : null"
            (click)="handleClick($event)"
        >
            @if (loading()) {
                <app-spinner size="xs" />
            } @else if (iconLeft(); as leftIcon) {
                <app-icon [name]="leftIcon" size="sm" />
            }

            <span class="inline-flex items-center gap-1.5">
                <ng-content />
            </span>

            @if (!loading() && iconRight(); as rightIcon) {
                <app-icon [name]="rightIcon" size="sm" />
            }
        </button>
    `,
})
export class AppButtonComponent {
    readonly variant = input<AppButtonVariant>('primary');
    readonly size = input<AppButtonSize>('md');
    readonly type = input<'button' | 'submit' | 'reset'>('button');
    readonly disabled = input<boolean>(false);
    readonly loading = input<boolean>(false);
    readonly fullWidth = input<boolean>(false);
    readonly iconLeft = input<AppIconName | undefined>(undefined);
    readonly iconRight = input<AppIconName | undefined>(undefined);
    readonly customClass = input<string>('');

    readonly clicked = output<MouseEvent>();

    protected readonly isDisabled = computed(
        () => this.disabled() || this.loading(),
    );

    protected readonly buttonClasses = computed(() => {
        const base =
            'inline-flex items-center justify-center font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed';
        const variantClass = VARIANT_CLASSES[this.variant()];
        const sizeClass = SIZE_CLASSES[this.size()];
        const widthClass = this.fullWidth() ? 'w-full' : '';
        const extra = this.customClass().trim();
        return [base, variantClass, sizeClass, widthClass, extra]
            .filter(Boolean)
            .join(' ');
    });

    protected handleClick(event: MouseEvent): void {
        if (this.isDisabled()) {
            event.preventDefault();
            event.stopPropagation();
            return;
        }
        this.clicked.emit(event);
    }
}
