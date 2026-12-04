import {
    ChangeDetectionStrategy,
    Component,
    input,
} from '@angular/core';

@Component({
    selector: 'app-form-field',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'block',
    },
    template: `
        <div class="space-y-1.5">
            <label
                [attr.for]="forId() ?? null"
                class="block text-sm font-medium text-slate-700"
            >
                {{ label() }}
                @if (required()) {
                    <span class="ml-0.5 text-rose-600" aria-hidden="true"
                        >*</span
                    >
                }
            </label>

            <div>
                <ng-content />
            </div>

            @if (error(); as errorMsg) {
                <p
                    class="text-xs font-medium text-rose-600"
                    role="alert"
                >
                    {{ errorMsg }}
                </p>
            } @else if (hint(); as hintMsg) {
                <p class="text-xs text-slate-500">
                    {{ hintMsg }}
                </p>
            }
        </div>
    `,
})
export class FormFieldComponent {
    readonly label = input.required<string>();
    readonly forId = input<string | undefined>(undefined);
    readonly required = input<boolean>(false);
    readonly hint = input<string | undefined>(undefined);
    readonly error = input<string | null | undefined>(undefined);
}
