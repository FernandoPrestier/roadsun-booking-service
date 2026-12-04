import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
    AppIconComponent,
    type AppIconName,
} from './app-icon.component';

const ALL_ICONS: AppIconName[] = [
    'building',
    'car',
    'calendar',
    'clock',
    'wrench',
    'check',
    'x',
    'refresh',
    'user',
    'logout',
    'plus',
    'history',
    'bell',
    'shield',
];

describe('AppIconComponent', () => {
    let fixture: ComponentFixture<AppIconComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [AppIconComponent],
        }).compileComponents();

        fixture = TestBed.createComponent(AppIconComponent);
    });

    it('renders every supported icon with SVG geometry', () => {
        for (const iconName of ALL_ICONS) {
            fixture.componentRef.setInput('name', iconName);
            fixture.detectChanges();

            const svg = (
                fixture.nativeElement as HTMLElement
            ).querySelector('svg');
            expect(svg).toBeTruthy();
            expect(svg?.children.length).toBeGreaterThan(0);
            expect(svg?.getAttribute('aria-hidden')).toBe('true');
        }
    });

    it('applies size classes and accessible label when provided', () => {
        fixture.componentRef.setInput('name', 'shield');
        fixture.componentRef.setInput('size', 'lg');
        fixture.componentRef.setInput('ariaLabel', 'ROADSUN Security');
        fixture.detectChanges();

        const svg = (
            fixture.nativeElement as HTMLElement
        ).querySelector('svg');
        expect(svg?.getAttribute('class')).toContain('h-6');
        expect(svg?.getAttribute('class')).toContain('w-6');
        expect(svg?.getAttribute('aria-label')).toBe(
            'ROADSUN Security',
        );
        expect(svg?.getAttribute('role')).toBe('img');
        expect(svg?.getAttribute('aria-hidden')).toBeNull();
    });
});
