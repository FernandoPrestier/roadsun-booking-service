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
} from '../../atoms/app-icon/app-icon.component';

export type AlertBannerVariant =
    'success' | 'error' | 'info' | 'warning';

const ALERT_STYLES: Record<
    AlertBannerVariant,
    { container: string; icon: AppIconName; iconColor: string }
> = {
    success: {
        container:
            'border-emerald-200 bg-emerald-50 text-emerald-900',
        icon: 'check',
        iconColor: 'text-emerald-600',
    },
    error: {
        container: 'border-rose-200 bg-rose-50 text-rose-900',
        icon: 'x',
        iconColor: 'text-rose-600',
    },
    info: {
        container: 'border-sky-200 bg-sky-50 text-sky-900',
        icon: 'bell',
        iconColor: 'text-sky-600',
    },
    warning: {
        container: 'border-amber-200 bg-amber-50 text-amber-900',
        icon: 'clock',
        iconColor: 'text-amber-600',
    },
};

@Component({
    selector: 'app-alert-banner',
    standalone: true,
    imports: [AppIconComponent],
    changeDetection: ChangeDetectionStrategy.OnPush,
    templateUrl: './alert-banner.component.html',
})
export class AlertBannerComponent {
    readonly variant = input<AlertBannerVariant>('info');
    readonly title = input<string | undefined>(undefined);
    readonly message = input<string | undefined>(undefined);
    readonly dismissible = input<boolean>(false);

    readonly dismissed = output<void>();

    protected readonly containerClasses = computed(() => {
        const style = ALERT_STYLES[this.variant()];
        return `rounded-xl border px-4 py-3 ${style.container}`;
    });

    protected readonly iconName = computed(
        () => ALERT_STYLES[this.variant()].icon,
    );

    protected readonly iconColorClass = computed(
        () => ALERT_STYLES[this.variant()].iconColor,
    );
}
