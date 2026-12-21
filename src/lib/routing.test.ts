import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildToolShareUrl,
  formatHashForPage,
  LEAD_CAMPAIGN_LINKS,
  parsePageFromHash,
  parseRouteFromLocation,
} from './routing.ts';

test('parsePageFromHash supports basic static slugs and falls back to home', () => {
  assert.equal(parsePageFromHash(''), 'home');
  assert.equal(parsePageFromHash('#/'), 'home');
  assert.equal(parsePageFromHash('#/wage'), 'wage');
  assert.equal(parsePageFromHash('#/receipt?focus=1'), 'receipt');
  assert.equal(parsePageFromHash('#/unknown-slug'), 'home');
});

test('parseRouteFromLocation enables single-tool focus mode from hash or query', () => {
  assert.deepEqual(parseRouteFromLocation('#/receipt?focus=1', ''), {
    page: 'receipt',
    focused: true,
  });
  assert.deepEqual(parseRouteFromLocation('', '?tool=wage&focus=1'), {
    page: 'wage',
    focused: true,
  });
  assert.deepEqual(parseRouteFromLocation('', '?lead=compare&focus=true'), {
    page: 'compare',
    focused: true,
  });
  assert.deepEqual(parseRouteFromLocation('#/phone', ''), {
    page: 'phone',
    focused: false,
  });
});

test('parseRouteFromLocation never enables focus mode on home or protocol and ignores arbitrary params', () => {
  assert.deepEqual(parseRouteFromLocation('#/?focus=1&salary=99999', ''), {
    page: 'home',
    focused: false,
  });
  assert.deepEqual(parseRouteFromLocation('#/protocol?focus=1', ''), {
    page: 'protocol',
    focused: false,
  });
  assert.deepEqual(parseRouteFromLocation('', '?tool=invalid&salary=50000&focus=1'), {
    page: 'home',
    focused: false,
  });
});

test('formatHashForPage and buildToolShareUrl generate clean privacy-safe URLs', () => {
  assert.equal(formatHashForPage('home', true), '#/');
  assert.equal(formatHashForPage('receipt', false), '#/receipt');
  assert.equal(formatHashForPage('receipt', true), '#/receipt?focus=1');
  assert.equal(formatHashForPage('protocol', true), '#/protocol');
  assert.equal(
    buildToolShareUrl('wage', true, 'https://tools.keepmoving.co.in/'),
    'https://tools.keepmoving.co.in/#/wage?focus=1',
  );
  assert.ok(LEAD_CAMPAIGN_LINKS.some((item) => item.page === 'receipt' && item.flagship));
  assert.ok(LEAD_CAMPAIGN_LINKS.some((item) => item.page === 'wage' && item.flagship));
});
