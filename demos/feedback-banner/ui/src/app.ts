import { createElement } from 'specifyjs';
import { useState } from 'specifyjs/hooks';
import { createRoot } from 'specifyjs/dom';
import { Banner } from '../../../../components/feedback/banner/src/index';
import type { BannerVariant } from '../../../../components/feedback/banner/src/index';

function Demo() {
  const [dismissed, setDismissed] = useState<Record<string, boolean>>({});

  const resetAll = () => setDismissed({});

  const variants: BannerVariant[] = ['info', 'success', 'warning', 'danger'];

  return createElement(
    'div',
    null,
    // All 4 variants
    ...variants.map((variant) =>
      dismissed[variant]
        ? null
        : createElement(Banner, {
            variant,
            title: `${variant.charAt(0).toUpperCase() + variant.slice(1)} Banner`,
            message: `This is a ${variant} banner with a title and dismiss button.`,
            dismissible: true,
            onDismiss: () => setDismissed((prev: Record<string, boolean>) => ({ ...prev, [variant]: true })),
          }),
    ),

    createElement(
      'div',
      { className: 'app' },
      createElement('h1', null, 'Banner Demo'),
      createElement(
        'button',
        {
          onClick: resetAll,
          style: { marginBottom: '16px', padding: '8px 16px', borderRadius: '6px', border: '1px solid #d1d5db', cursor: 'pointer' },
        },
        'Reset All Banners',
      ),

      createElement(
        'section',
        { className: 'card' },
        createElement('h2', null, 'Without Dismiss'),
        createElement(Banner, { variant: 'info', message: 'This banner cannot be dismissed.' }),
      ),

      createElement(
        'section',
        { className: 'card' },
        createElement('h2', null, 'Title Only'),
        createElement(Banner, { variant: 'warning', title: 'Maintenance', message: 'Scheduled downtime tonight at 11 PM.' }),
      ),

      createElement(
        'section',
        { className: 'card' },
        createElement('h2', null, 'Long Message (Ellipsis)'),
        createElement(Banner, {
          variant: 'danger',
          message: 'This is a very long banner message that should be truncated with an ellipsis when it exceeds the available width of the container. Hover to see the full text via tooltip.',
        }),
      ),

      createElement(
        'section',
        { className: 'card' },
        createElement('h2', null, 'Custom ARIA Label'),
        createElement(Banner, {
          variant: 'success',
          message: 'Internal announcement for staff.',
          ariaLabel: 'Internal announcements',
        }),
      ),
    ),
  );
}

const root = createRoot(document.getElementById('root')!);
root.render(createElement(Demo, null));
