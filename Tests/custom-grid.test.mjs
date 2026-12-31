import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compileString } from 'sass';
import { fileURLToPath } from 'node:url';
import { readFileSync, readdirSync } from 'node:fs';
test('grid can generate 24 configured columns without modifying default',()=>{
  const src=fileURLToPath(new URL('../Src/Scss',import.meta.url));
  const result=compileString('@use "Layout/Grid" with ($columns: 24);',{loadPaths:[src]}).css;
  assert.match(result,/repeat\(24, minmax\(0, 1fr\)\)/);
  assert.match(result,/\.es-span-md-24/);
  assert.doesNotMatch(result,/\.es-span-md-25/);
});
test('main entrypoint exposes supported grid customization and rejects invalid values',()=>{
  const src=fileURLToPath(new URL('../Src/Scss',import.meta.url));
  const result=compileString('@use "EnderStyle" with ($grid-columns: 24, $grid-breakpoints: (md: 40rem, lg: 60rem));',{loadPaths:[src]}).css;
  assert.match(result,/repeat\(24, minmax\(0, 1fr\)\)/);
  assert.match(result,/min-width: 40rem/);
  assert.match(result,/\.es-span-lg-24/);
  assert.match(result,/\.es-button/);
  for(const columns of [0,-1,1.5,'12px','"invalid"'])assert.throws(()=>compileString('@use "EnderStyle" with ($grid-columns: '+columns+');',{loadPaths:[src]}),/positive unitless integer/);
});

test('expanded grid options retain the six responsive tiers and expose layout settings',()=>{
  const src=fileURLToPath(new URL('../Src/Scss',import.meta.url));
  const css=compileString('@use "EnderStyle" with ($grid-gap: .75rem, $grid-auto-min: 10rem, $grid-container-max-width: 80rem, $grid-container-padding: 1.25rem, $grid-container-widths: (sm: 32rem, md: 44rem, lg: 60rem, xl: 76rem, xxl: 90rem));',{loadPaths:[src]}).css;
  for(const key of ['sm','md','lg','xl','xxl']){
    assert.ok(css.includes('.es-span-'+key+'-12'));assert.ok(css.includes('.es-grid--cols-'+key+'-4'));assert.ok(css.includes('.es-gap-x-'+key+'-2'));
  }
  assert.match(css,/var\(--es-grid-gap, 0.75rem\)/);assert.match(css,/var\(--es-grid-auto-min, 10rem\)/);
  assert.match(css,/max-inline-size: 90rem/);assert.match(css,/padding-inline: 1.25rem/);assert.match(css,/80rem/);
});

test('composition and utility scales are configurable through the SCSS entrypoint',()=>{
  const src=fileURLToPath(new URL('../Src/Scss',import.meta.url));
  const css=compileString('@use "EnderStyle" with ($config-spacing-scale: (0: 0, 1: .25rem, 2: .5rem, 7: 3rem), $config-composition-gap: 1.25rem, $config-utility-radii: (none: 0, lg: 1.5rem), $config-utility-widths: (40: 40%, auto: auto), $grid-breakpoints: (md: 42rem));',{loadPaths:[src]}).css;
  assert.match(css,/var\(--es-composition-gap, 1.25rem\)/);
  assert.match(css,/\.es-gap-md-7\s*\{\s*gap: 3rem/);
  assert.match(css,/\.es-rounded-md-lg\s*\{\s*border-radius: 1.5rem/);
  assert.match(css,/\.es-w-md-40\s*\{\s*inline-size: 40%/);
  assert.match(css,/min-width: 42rem/);
  assert.ok(css.includes('.es-stack--horizontal-md'));
  assert.ok(css.includes('.es-w-full'));
  assert.ok(css.includes('.es-overflow-y-md-auto'));
  assert.ok(css.includes('.es-position-md-sticky'));
});

test('native meter height and radius can be configured at the SCSS entrypoint',()=>{
 const src=fileURLToPath(new URL('../Src/Scss',import.meta.url));
 const css=compileString('@use "EnderStyle" with ($config-meter-height: 1.1rem, $config-meter-radius: .2rem);',{loadPaths:[src]}).css;
 assert.match(css,/block-size: var\(--es-meter-height, 1.1rem\)/);
 assert.match(css,/border-radius: var\(--es-meter-radius, 0.2rem\)/);
 assert.match(css,/::-webkit-meter-even-less-good-value/);
 assert.match(css,/:-moz-meter-sub-sub-optimum::-moz-meter-bar/);
});

test('native timeline marker and gap accept public Sass configuration',()=>{
 const src=fileURLToPath(new URL('../Src/Scss',import.meta.url));
 const css=compileString('@use "EnderStyle" with ($config-timeline-marker-size: 2rem, $config-timeline-gap: .5rem, $grid-breakpoints: (md: 42rem));',{loadPaths:[src]}).css;
 assert.match(css,/--es-timeline-marker-size:2rem/);assert.match(css,/--es-timeline-gap:0.5rem/);
 assert.ok(css.includes('.es-timeline--alternating'));assert.ok(css.includes('.es-timeline--horizontal'));
 assert.match(css,/min-width: 42rem/);
});

test('native rating size and gap are configurable through the SCSS entrypoint',()=>{
 const src=fileURLToPath(new URL('../Src/Scss',import.meta.url));
 const css=compileString('@use "EnderStyle" with ($config-rating-size: 2rem, $config-rating-gap: .5rem);',{loadPaths:[src]}).css;
 assert.match(css,/--es-rating-size:2rem/);assert.match(css,/--es-rating-gap:0.5rem/);
 assert.ok(css.includes('@supports selector(:has(*))'));assert.ok(css.includes('input:focus-visible'));
});

test('native tree and quantity scales can be configured at the SCSS entrypoint',()=>{
 const src=fileURLToPath(new URL('../Src/Scss',import.meta.url));
 const css=compileString('@use "EnderStyle" with ($config-tree-indent: 2rem, $config-tree-gap: .3rem, $config-quantity-width: 7rem, $config-quantity-gap: .5rem);',{loadPaths:[src]}).css;
 assert.match(css,/--es-tree-indent:2rem/);assert.match(css,/--es-tree-gap:0.3rem/);assert.match(css,/--es-quantity-width:7rem/);assert.match(css,/--es-quantity-gap:0.5rem/);
});

test('duration and temporal dimensions can be configured at the SCSS entrypoint',()=>{
 const src=fileURLToPath(new URL('../Src/Scss',import.meta.url));
 const css=compileString('@use "EnderStyle" with ($config-duration-unit-width: 7rem, $config-duration-gap: .3rem, $config-temporal-width: 15rem, $config-temporal-gap: .5rem);',{loadPaths:[src]}).css;
 assert.match(css,/--es-duration-unit-width:7rem/);assert.match(css,/--es-duration-gap:0.3rem/);assert.match(css,/--es-temporal-width:15rem/);assert.match(css,/--es-temporal-gap, 0.5rem/);
});

test('split pane and application layout dimensions accept Sass configuration',()=>{
 const src=fileURLToPath(new URL('../Src/Scss',import.meta.url));
 const css=compileString('@use "EnderStyle" with ($config-split-handle-size: 1.5rem, $config-split-height: 22rem, $config-app-sidebar-width: 10rem, $config-app-gap: .5rem);',{loadPaths:[src]}).css;
 assert.match(css,/--es-split-handle-size:1.5rem/);assert.match(css,/--es-split-height:22rem/);assert.match(css,/--es-app-sidebar-width:10rem/);assert.match(css,/--es-app-gap:0.5rem/);
});

test('filter and statistics dimensions accept Sass configuration',()=>{
 const src=fileURLToPath(new URL('../Src/Scss',import.meta.url));
 const css=compileString('@use "EnderStyle" with ($config-filter-gap: .8rem, $config-stat-padding: .5rem 1rem, $config-stat-value-size: 2rem);',{loadPaths:[src]}).css;
 assert.match(css,/--es-filter-gap, 0.8rem/);assert.match(css,/--es-stat-padding:0.5rem 1rem/);assert.match(css,/--es-stat-value-size:2rem/);
});

test('bulk selection and empty state dimensions accept Sass configuration',()=>{
 const src=fileURLToPath(new URL('../Src/Scss',import.meta.url));
 const css=compileString('@use "EnderStyle" with ($config-bulk-gap: .8rem, $config-empty-padding: 1rem 2rem, $config-empty-icon-size: 3rem);',{loadPaths:[src]}).css;
 assert.match(css,/--es-bulk-gap, 0.8rem/);assert.match(css,/--es-empty-padding:1rem 2rem/);assert.match(css,/--es-empty-icon-size:3rem/);
});

test('table scroll and clipboard dimensions accept Sass configuration',()=>{
 const src=fileURLToPath(new URL('../Src/Scss',import.meta.url));
 const css=compileString('@use "EnderStyle" with ($config-table-scroll-height: 20rem, $config-table-wide-min-width: 48rem, $config-table-pin-max: 10rem, $config-copy-gap: .8rem);',{loadPaths:[src]}).css;
 assert.match(css,/--es-table-scroll-height, 20rem/);assert.match(css,/--es-table-min-width, 48rem/);assert.match(css,/--es-table-pin-max, 10rem/);assert.match(css,/--es-copy-gap, 0.8rem/);
});

test('validation summaries and inline editing dimensions accept Sass configuration',()=>{
 const src=fileURLToPath(new URL('../Src/Scss',import.meta.url));
 const css=compileString('@use "EnderStyle" with ($config-validation-gap: .8rem, $config-validation-padding: 1rem 2rem, $config-inline-edit-gap: .65rem);',{loadPaths:[src]}).css;
 assert.match(css,/--es-validation-gap, 0.8rem/);assert.match(css,/--es-validation-padding, 1rem 2rem/);assert.match(css,/--es-inline-edit-gap, 0.65rem/);
});

test('context menu width and keycap scale are configurable',()=>{
 const src=fileURLToPath(new URL('../Src/Scss',import.meta.url));
 const css=compileString('@use "EnderStyle" with ($config-context-width: 16rem, $config-key-size: .9em);',{loadPaths:[src]}).css;
 assert.match(css,/--es-context-width, 16rem/);assert.match(css,/--es-key-size, 0.9em/);
});

test('command palette width and reorder gap are configurable',()=>{
 const src=fileURLToPath(new URL('../Src/Scss',import.meta.url));
 const css=compileString('@use "EnderStyle" with ($config-command-width: 34rem, $config-reorder-gap: .7rem);',{loadPaths:[src]}).css;
 assert.match(css,/--es-command-width, 34rem/);assert.match(css,/--es-reorder-gap, 0.7rem/);
});

test('color picker width and transfer dimensions accept Sass configuration',()=>{
 const src=fileURLToPath(new URL('../Src/Scss',import.meta.url));
 const css=compileString('@use "EnderStyle" with ($config-color-picker-size: 5rem, $config-transfer-gap: .8rem, $config-transfer-height: 12rem);',{loadPaths:[src]}).css;
 assert.match(css,/--es-color-size, 5rem/);assert.match(css,/--es-transfer-gap, 0.8rem/);assert.match(css,/--es-transfer-height, 12rem/);
});

test('adaptive textarea and detail list dimensions accept Sass configuration',()=>{
 const src=fileURLToPath(new URL('../Src/Scss',import.meta.url));
 const css=compileString('@use "EnderStyle" with ($config-text-min-height: 4rem, $config-text-max-height: 16rem, $config-detail-label-width: 13rem, $config-detail-padding: .8rem 1rem);',{loadPaths:[src]}).css;
 assert.match(css,/--es-text-min-height, 4rem/);assert.match(css,/--es-text-max-height, 16rem/);assert.match(css,/--es-detail-label-width, 13rem/);assert.match(css,/--es-detail-padding, 0.8rem 1rem/);
});

test('scroll region and image comparison dimensions accept Sass configuration',()=>{
 const src=fileURLToPath(new URL('../Src/Scss',import.meta.url));
 const css=compileString('@use "EnderStyle" with ($config-scroll-item-width: 13rem, $config-scroll-gap: .8rem, $config-scroll-height: 16rem, $config-compare-width: 36rem);',{loadPaths:[src]}).css;
 assert.match(css,/--es-scroll-item-width, 13rem/);assert.match(css,/--es-scroll-gap, 0.8rem/);assert.match(css,/--es-scroll-height, 16rem/);assert.match(css,/--es-compare-width, 36rem/);
});
test('image gallery and anchor navigation dimensions accept Sass configuration',()=>{
 const src=fileURLToPath(new URL('../Src/Scss',import.meta.url));
 const css=compileString('@use "EnderStyle" with ($config-lightbox-thumb: 12rem, $config-lightbox-gap: .9rem, $config-lightbox-width: 35rem, $config-anchor-offset: 4rem, $config-anchor-inset: 1rem);',{loadPaths:[src]}).css;
 assert.match(css,/--es-lightbox-thumb, 12rem/);assert.match(css,/--es-lightbox-gap, 0.9rem/);assert.match(css,/--es-lightbox-width, 35rem/);assert.match(css,/--es-anchor-offset, 4rem/);assert.match(css,/--es-anchor-inset, 1rem/);
});
test('repeatable fields and search dimensions accept Sass configuration',()=>{
 const src=fileURLToPath(new URL('../Src/Scss',import.meta.url));
 const css=compileString('@use "EnderStyle" with ($config-repeat-gap: .9rem, $config-repeat-field-width: 12rem, $config-repeat-padding: .7rem, $config-search-width: 22rem, $config-search-clear-space: 2.5rem);',{loadPaths:[src]}).css;
 assert.match(css,/--es-repeat-gap, 0.9rem/);assert.match(css,/--es-repeat-field-width, 12rem/);assert.match(css,/--es-repeat-padding, 0.7rem/);assert.match(css,/--es-search-width, 22rem/);assert.match(css,/--es-search-clear-space, 2.5rem/);
});
test('conditional fields and file selection dimensions accept Sass configuration',()=>{
 const src=fileURLToPath(new URL('../Src/Scss',import.meta.url));
 const css=compileString('@use "EnderStyle" with ($config-conditional-gap: .8rem, $config-conditional-padding: .75rem, $config-file-field-width: 26rem, $config-file-field-padding: .5rem 1rem);',{loadPaths:[src]}).css;
 assert.match(css,/--es-conditional-gap, 0.8rem/);assert.match(css,/--es-conditional-padding, 0.75rem/);assert.match(css,/--es-file-field-width, 26rem/);assert.match(css,/--es-file-field-padding, 0.5rem 1rem/);
});


test('established component Sass options are public and each affects the generated CSS',()=>{
 const src=fileURLToPath(new URL('../Src/Scss',import.meta.url));
 const config={
  "button-gap": "0.591rem",
  "button-height": "2.844rem",
  "button-padding": "0.697rem 1.097rem",
  "button-radius": "0.55rem",
  "button-height-sm": "2.103rem",
  "button-padding-sm": "0.406rem 0.706rem",
  "button-font-sm": "0.984rem",
  "button-height-lg": "3.362rem",
  "button-padding-lg": "0.915rem 1.515rem",
  "button-font-lg": "1.243rem",
  "field-gap": "0.571rem",
  "field-margin": "1.124rem",
  "field-height": "2.877rem",
  "field-padding": "0.73rem 0.93rem",
  "field-radius": "0.583rem",
  "textarea-height": "6.136rem",
  "check-size": "1.339rem",
  "fieldset-padding": "1.142rem",
  "fieldset-radius": "0.645rem",
  "select-picker-radius": "0.748rem",
  "select-option-padding": "0.751rem 0.901rem",
  "card-radius": "0.904rem",
  "card-body-padding-block": "0.907rem",
  "card-padding-inline": "1.41rem",
  "card-edge-padding-block": "0.663rem",
  "card-title-size": "1.316rem",
  "card-compact-body-block": "0.619rem",
  "card-compact-inline": "0.922rem",
  "card-compact-edge-block": "0.475rem",
  "card-spacious-body-block": "1.328rem",
  "card-spacious-inline": "1.931rem",
  "card-spacious-edge-block": "0.934rem",
  "card-actions-gap": "0.687rem",
  "card-media-radius": "0.89rem",
  "card-group-min": "16.193rem",
  "card-group-gap": "1.196rem",
  "navbar-opacity": "52%",
  "navbar-blur": "13px",
  "navbar-saturation": "129%",
  "navbar-radius": "1.058rem",
  "navbar-float-inline": "1.211rem",
  "navbar-float-block": "0.964rem",
  "navbar-padding-block": "0.397rem",
  "navbar-padding-inline": "1.22rem",
  "navbar-control-height": "2.973rem",
  "navbar-logo-height": "2.476rem",
  "navbar-logo-max-width": "11.229rem",
  "navbar-inner-gap": "0.882rem",
  "navbar-link-gap": "0.435rem",
  "dropdown-trigger-padding": "0.788rem 0.988rem",
  "dropdown-min-width": "12.241rem",
  "dropdown-max-width": "24.244rem",
  "dropdown-panel-radius": "0.897rem",
  "dropdown-panel-padding": "0.6rem",
  "dropdown-gap": "0.553rem",
  "dropdown-item-padding": "0.806rem 0.906rem",
  "badge-gap": "0.559em",
  "badge-padding": "0.512em 0.862em",
  "badge-radius": "100.265vw",
  "badge-size": "1.068rem",
  "alert-padding": "1.271rem",
  "alert-radius": "0.724rem",
  "alert-compact-padding": "0.827rem 1.027rem",
  "alert-rounded-radius": "1.28rem",
  "toast-stack-gap": "0.933rem",
  "toast-stack-width": "24.286rem",
  "toast-gap": "1.039rem",
  "toast-radius": "0.892rem",
  "toast-padding": "1.145rem 1.295rem",
  "progress-height": "1.098rem",
  "progress-radius": "100.301vw",
  "progress-stripe-size": "1.304rem",
  "progress-duration": "1.157s",
  "progress-height-sm": "0.76rem",
  "progress-height-lg": "1.663rem",
  "progress-rounded-radius": "0.616rem",
  "spinner-size": "2.069rem",
  "spinner-stroke": "0.502rem",
  "spinner-duration": "1.175s",
  "loading-gap": "0.978rem",
  "spinner-size-sm": "1.331rem",
  "spinner-stroke-sm": "0.459rem",
  "spinner-size-lg": "3.337rem",
  "spinner-stroke-lg": "0.59rem",
  "loading-dot-size": "0.793rem",
  "loading-dot-gap": "0.646rem",
  "loading-dot-duration": "1.499s",
  "skeleton-size": "1.352rem",
  "skeleton-radius": "0.705rem",
  "skeleton-block-height": "8.358rem",
  "skeleton-circle-size": "3.361rem",
  "skeleton-duration": "2.014s",
  "skeleton-gap": "1.017rem"
};
 const code='@use "EnderStyle" with ('+Object.entries(config).map(([key,value])=>'$config-'+key+': '+value).join(', ')+');';
 const css=compileString(code,{loadPaths:[src]}).css;
 for(const [key,value] of Object.entries(config)){const actual=value.split(/\s+/);for(const token of actual)assert.ok(css.includes(token),key+' missing '+token);}
 assert.match(css,/--es-navbar-opacity:[^;]+%;/);assert.match(css,/background-position: [0-9.]+rem 0/);
});


test('navigation, media, overlays and tables expose effective Sass options',()=>{
 const src=fileURLToPath(new URL('../Src/Scss',import.meta.url));
 const config={
  "tabs-gap": "0.471rem",
  "tabs-list-padding": "0.374rem",
  "tabs-tab-padding": "0.777rem 1.027rem",
  "tabs-tab-radius": "0.53rem",
  "tabs-panel-padding": "1.133rem",
  "tabs-panel-radius": "0.686rem",
  "tabs-panel-spacing": "0.889rem",
  "tabs-icon-size": "1.292em",
  "tabs-icon-gap": "0.595rem",
  "tabs-underline-gap": "0.298rem",
  "tabs-underline-radius": "0.551rem",
  "tabs-underline-thickness": "6px",
  "tabs-joined-gap": "4px",
  "tabs-joined-padding": "4px",
  "tabs-joined-radius": "0.663rem",
  "tabs-joined-edge-radius": "0.616rem",
  "tabs-vertical-gap": "0.919rem",
  "tabs-vertical-list-width": "10.172rem",
  "tabs-vertical-panel-width": "19.175rem",
  "pagination-gap": "0.528rem",
  "pagination-size": "2.681rem",
  "pagination-padding": "0.634rem 0.884rem",
  "pagination-radius": "0.587rem",
  "pagination-compact-size": "2.19rem",
  "pagination-compact-padding": "0.443rem 0.643rem",
  "pagination-compact-font": "1.071rem",
  "pagination-ellipsis-width": "1.949rem",
  "pagination-disabled-opacity": "0.55",
  "nav-radius": "0.805rem",
  "nav-padding": "0.958rem",
  "nav-gap": "0.961rem",
  "nav-brand-size": "1.314rem",
  "nav-links-gap": "0.517rem",
  "nav-link-padding": "0.87rem 1.07rem",
  "nav-link-radius": "0.623rem",
  "nav-compact-padding": "0.576rem",
  "nav-compact-gap": "0.629rem",
  "nav-compact-links-gap": "0.382rem",
  "nav-compact-link-padding": "0.585rem 0.835rem",
  "nav-compact-font": "1.113rem",
  "nav-underline-thickness": "5px",
  "nav-justified-width": "5.244rem",
  "sidebar-width": "16.247rem",
  "sidebar-layout-gap": "1.25rem",
  "sidebar-radius": "0.903rem",
  "sidebar-padding": "1.006rem",
  "sidebar-title-margin": "0.859rem 0.759rem",
  "sidebar-title-size": "1.062rem",
  "sidebar-nested-indent": "1.115rem",
  "sidebar-nested-margin": "0.518rem",
  "sidebar-link-gap": "0.821rem",
  "sidebar-link-padding": "0.924rem 0.874rem",
  "sidebar-link-radius": "0.677rem",
  "sidebar-chevron-size": "0.73em",
  "sidebar-compact-padding": "0.683rem",
  "sidebar-compact-font": "1.161rem",
  "sidebar-compact-title-margin": "0.639rem 0.589rem",
  "sidebar-compact-title-size": "1.042rem",
  "sidebar-compact-link-padding": "0.595rem 0.695rem",
  "sidebar-compact-link-gap": "0.698rem",
  "sidebar-compact-nested-indent": "0.851rem",
  "sidebar-compact-nested-margin": "0.454rem",
  "sidebar-compact-link-size": "1.107rem",
  "drawer-width": "24.31rem",
  "drawer-height": "24.313rem",
  "drawer-duration": "209ms",
  "drawer-header-gap": "0.919rem",
  "drawer-padding": "1.322rem",
  "drawer-title-size": "1.475rem",
  "drawer-footer-gap": "0.828rem",
  "drawer-max-viewport-height": "86",
  "tooltip-max-width": "20.334rem",
  "tooltip-padding": "0.787rem 1.037rem",
  "tooltip-radius": "0.79rem",
  "tooltip-font-size": "1.218rem",
  "tooltip-line-height": "1.696",
  "popover-width": "20.349rem",
  "popover-max-height": "24.352rem",
  "popover-padding": "1.355rem",
  "popover-radius": "1.058rem",
  "popover-title-size": "1.461rem",
  "popover-title-gap": "0.814rem",
  "popover-body-margin": "0.867rem",
  "popover-actions-gap": "0.87rem",
  "popover-actions-margin": "1.173rem",
  "media-radius": "1.026rem",
  "figure-gap": "0.829rem",
  "figure-caption-size": "1.257rem",
  "gallery-min-width": "12.385rem",
  "gallery-gap": "1.388rem",
  "carousel-radius": "1.141rem",
  "carousel-padding": "1.394rem",
  "carousel-slide-gap": "1.397rem",
  "carousel-controls-gap": "0.9rem",
  "carousel-controls-margin": "1.203rem",
  "carousel-indicators-gap": "0.756rem",
  "carousel-indicator-size": "2.409rem",
  "carousel-indicator-radius": "0.762rem",
  "carousel-disabled-opacity": "0.47",
  "carousel-status-margin": "1.018rem",
  "carousel-status-size": "1.296rem",
  "table-radius": "0.974rem",
  "table-caption-padding": "1.177rem",
  "table-cell-padding-block": "1.18rem",
  "table-cell-padding-inline": "1.183rem",
  "table-compact-block": "0.786rem",
  "table-compact-inline": "0.989rem",
  "table-spacious-block": "1.592rem",
  "table-spacious-inline": "1.445rem",
  "table-hover-strength": "15%",
  "table-sort-gap": "1.051rem",
  "table-sort-height": "2.454rem",
  "table-sort-radius": "0.757rem",
  "table-sort-padding": "0.61rem 0.66rem"
};
 const css=compileString('@use "EnderStyle" with ('+Object.entries(config).map(([key,value])=>'$config-'+key+': '+value).join(', ')+');',{loadPaths:[src]}).css;
 for(const [key,value] of Object.entries(config)){for(const token of value.split(/\s+/))assert.ok(css.includes(token),key+' missing '+token);}
 assert.match(css,/block-size: min\(var\(--es-drawer-height\), 86dvh\)/);
 assert.match(css,/block-size: min\(var\(--es-drawer-height\), 86vh\)/);
});


test('disclosures, avatars and native form controls expose effective Sass options',()=>{
 const src=fileURLToPath(new URL('../Src/Scss',import.meta.url));
 const config={
  "accordion-gap": "0.543rem",
  "disclosure-radius": "0.646rem",
  "disclosure-margin": "0.749rem",
  "disclosure-summary-padding": "1.002rem 1.102rem",
  "disclosure-body-padding": "1.105rem",
  "dialog-width": "36.108rem",
  "dialog-viewport-space": "2.111rem",
  "dialog-radius": "0.864rem",
  "dialog-padding": "1.367rem",
  "dialog-title-size": "1.37rem",
  "dialog-actions-gap": "0.873rem",
  "dialog-backdrop-opacity": "0.69",
  "list-padding": "0.929rem 1.129rem",
  "list-radius": "0.782rem",
  "list-compact-padding": "0.555rem 0.785rem",
  "list-action-gap": "0.838rem",
  "list-action-height": "2.891rem",
  "list-row-gap": "0.894rem",
  "list-body-width": "8.147rem",
  "list-description-size": "1.025em",
  "avatar-size": "2.653rem",
  "avatar-radius": "53%",
  "avatar-font-scale": "0.43",
  "avatar-small-size": "1.912rem",
  "avatar-large-size": "3.665rem",
  "avatar-xl-size": "5.168rem",
  "avatar-rounded-radius": "0.771rem",
  "avatar-icon-size": "61%",
  "avatar-group-gap": "0.427rem",
  "avatar-overlap": "0.53rem",
  "avatar-overlap-border": "3.5px",
  "breadcrumb-gap": "0.786rem",
  "breadcrumb-row-gap": "0.489rem",
  "breadcrumb-margin": "0.692rem",
  "breadcrumb-chevron-size": "0.595rem",
  "breadcrumb-chevron-thickness": "3px",
  "breadcrumb-slash-height": "1.201em",
  "select-search-gap": "0.704rem",
  "select-search-height": "7.207rem",
  "dropzone-gap": "0.86rem",
  "dropzone-padding": "1.463rem",
  "dropzone-radius": "0.866rem",
  "dropzone-border-width": "3.5px",
  "date-range-width": "12.222rem",
  "date-range-gap": "0.975rem",
  "switch-gap": "0.878rem",
  "switch-height": "2.981rem",
  "switch-track-width": "3.034rem",
  "switch-track-height": "1.787rem",
  "switch-thumb-inset": "0.42rem",
  "switch-thumb-size": "1.293rem",
  "range-height": "2.496rem",
  "range-label-size": "1.049rem",
  "file-input-height": "3.002rem",
  "file-input-radius": "0.705rem",
  "file-input-button-padding": "0.908rem 1.058rem",
  "file-input-button-gap": "0.861rem",
  "file-input-button-height": "2.914rem",
  "group-gap": "0.767rem",
  "group-button-radius": "0.72rem",
  "segmented-gap": "0.573rem",
  "segmented-padding": "0.576rem",
  "segmented-radius": "0.929rem",
  "segmented-label-height": "2.782rem",
  "segmented-label-radius": "0.685rem",
  "segmented-label-padding": "0.688rem 1.088rem",
  "input-group-radius": "0.741rem",
  "input-group-addon-padding": "0.844rem 0.944rem",
  "input-group-addon-height": "3.047rem",
  "floating-label-gap": "0.6rem",
  "floating-label-height": "3.803rem",
  "floating-label-padding": "1.856rem 0.756rem",
  "floating-label-textarea-height": "6.559rem",
  "floating-label-inset-inline": "1.112rem",
  "floating-label-inset-block": "0.765rem",
  "floating-label-size": "1.068rem",
  "floating-label-rest-inset": "1.371rem",
  "floating-label-rest-size": "1.324rem",
  "floating-label-transition": "0.477s",
  "password-gap": "0.68rem",
  "password-input-width": "8.333rem",
  "password-toggle-size": "3.086rem",
  "password-toggle-radius": "0.789rem",
  "password-toggle-padding": "0.892rem 1.092rem",
  "password-meter-height": "1.145rem",
  "password-meter-radius": "0.648rem",
  "chip-group-gap": "0.801rem",
  "chip-gap": "0.704rem",
  "chip-height": "2.357rem",
  "chip-padding": "0.61rem 1.06rem",
  "chip-radius": "101.1vw",
  "chip-font-size": "1.241rem",
  "chip-small-height": "1.869rem",
  "chip-small-padding": "0.522rem 0.872rem",
  "chip-small-font-size": "1.125rem",
  "chip-large-height": "2.878rem",
  "chip-large-padding": "0.781rem 1.281rem",
  "chip-large-font-size": "1.384rem",
  "chip-close-size": "1.887rem",
  "chip-close-font-size": "1.54rem",
  "stepper-gap": "1.393rem",
  "stepper-step-width": "9.396rem",
  "stepper-steps-gap": "0.949rem",
  "stepper-step-gap": "0.902rem",
  "stepper-step-radius": "0.905rem",
  "stepper-step-padding": "0.958rem",
  "stepper-marker-size": "2.161rem",
  "stepper-actions-gap": "0.914rem",
  "spoiler-radius": "1.067rem",
  "spoiler-padding": "1.17rem",
  "spoiler-content-gap": "1.223rem"
};
 const css=compileString('@use "EnderStyle" with ('+Object.entries(config).map(([key,value])=>'$config-'+key+': '+value).join(', ')+');',{loadPaths:[src]}).css;
 for(const [key,value] of Object.entries(config)){for(const token of value.split(/\s+/))assert.ok(css.includes(token),key+' missing '+token);}
});

test('logical positioning, order and stacking accept custom Sass maps at a custom breakpoint',()=>{
 const src=fileURLToPath(new URL('../Src/Scss',import.meta.url));
 const css=compileString('@use "EnderStyle" with ($config-utility-insets: (third: 33.333%, auto: auto), $config-utility-orders: (first: -2, late: 4), $config-utility-z-indices: (card: 7), $grid-breakpoints: (md: 42rem));',{loadPaths:[src]}).css;
 assert.match(css,/\.es-start-md-third\s*\{\s*inset-inline-start: 33\.333%/);
 assert.match(css,/\.es-inset-block-md-third\s*\{\s*inset-block: 33\.333%/);
 assert.match(css,/\.es-order-md-late\s*\{\s*order: 4/);
 assert.match(css,/\.es-z-md-card\s*\{\s*z-index: 7/);
 assert.match(css,/\.es-place-items-md-center\s*\{\s*place-items: center/);
 assert.match(css,/\.es-top-0\s*\{\s*inset-block-start: 0/);
});


test('modern native controls and content expose effective Sass options',()=>{
 const src=fileURLToPath(new URL('../Src/Scss',import.meta.url));
 const config={
  "otp-cell": "clamp(1.81rem,9.1vw,2.51rem)",
  "otp-font-size": "1.263rem",
  "otp-height": "3.116rem",
  "otp-compact-cell": "clamp(1.719rem,7.1vw,2.019rem)",
  "otp-compact-font-size": "1.122rem",
  "otp-compact-height": "2.625rem",
  "otp-separator-width": "2.1px",
  "temporal-compact-width": "9.131rem",
  "temporal-wide-width": "22.134rem",
  "temporal-mobile-font-size": "1.012rem",
  "temporal-mobile-padding": "0.64rem",
  "duration-legend-gap": "0.493rem",
  "duration-result-margin": "0.796rem",
  "duration-result-gap": "0.499rem",
  "duration-compact-gap": "0.402rem",
  "duration-compact-width": "4.155rem",
  "duration-vertical-multiplier": "2.158",
  "quantity-button-width": "2.661rem",
  "quantity-button-padding": "0.764rem",
  "quantity-compact-width": "4.167rem",
  "quantity-compact-gap": "0.32rem",
  "quantity-compact-button-width": "2.173rem",
  "quantity-compact-button-padding": "0.526rem",
  "quantity-compact-input-padding": "0.429rem",
  "transfer-actions-gap": "0.532rem",
  "transfer-status-margin": "0.635rem",
  "transfer-status-size": "1.063rem",
  "transfer-compact-height": "6.691rem",
  "tree-row-padding": "0.644rem 0.744rem",
  "tree-row-radius": "0.547rem",
  "tree-row-gap": "0.7rem",
  "tree-chevron-size": "0.653rem",
  "tree-chevron-gap": "0.356rem",
  "tree-compact-indent": "1.009rem",
  "tree-compact-gap": "0.312rem",
  "tree-compact-padding": "0.465rem 0.615rem",
  "tree-compact-font-size": "1.093rem",
  "tree-line-offset": "1.071rem",
  "tree-compact-line-offset": "0.774rem",
  "tree-box-radius": "0.727rem",
  "tree-box-padding": "0.73rem",
  "lightbox-tile-gap": "0.583rem",
  "lightbox-tile-radius": "0.736rem",
  "lightbox-caption-size": "1.114rem",
  "lightbox-compact-thumb": "7.242rem",
  "lightbox-compact-gap": "0.595rem",
  "lightbox-dialog-radius": "0.948rem",
  "lightbox-dialog-padding": "clamp(0.901rem,3.1vw,1.351rem)",
  "lightbox-viewport-margin": "1.754rem",
  "lightbox-dialog-gap": "0.907rem",
  "lightbox-control-gap": "0.71rem",
  "lightbox-title-size": "1.263rem",
  "lightbox-image-height": "66.1vh",
  "lightbox-image-radius": "0.619rem",
  "keys-gap": "0.522rem",
  "key-min-width": "1.825em",
  "key-min-height": "1.728em",
  "key-padding": "0.381em 0.661em",
  "key-edge-width": "4.1px",
  "key-radius": "0.587em",
  "key-compact-font-size": "1.04em",
  "key-compact-padding": "0.343em 0.543em",
  "key-sequence-gap": "0.696rem",
  "key-legend-width": "13.299rem",
  "key-legend-gap": "0.802rem 1.302rem",
  "key-legend-row-gap": "0.805rem",
  "key-legend-row-padding": "0.658rem",
  "rating-small-size": "1.461rem",
  "rating-small-gap": "0.414rem",
  "rating-large-size": "2.317rem",
  "rating-option-gap": "0.52rem",
  "rating-option-radius": "0.573rem",
  "timeline-line-size": "3.1px",
  "timeline-marker-border": "3.1px",
  "timeline-marker-font-scale": "0.912",
  "timeline-date-size": "1.135rem",
  "timeline-date-gap": "0.538rem",
  "timeline-title-size": "1.341rem",
  "timeline-title-gap": "0.594rem",
  "timeline-paragraph-gap": "0.597rem",
  "timeline-compact-marker": "1.2rem",
  "timeline-compact-gap": "0.903rem",
  "timeline-square-radius": "0.556rem",
  "timeline-icon-marker": "2.359rem",
  "timeline-horizontal-width": "9.362rem",
  "timeline-horizontal-bottom": "0.865rem",
  "timeline-horizontal-padding": "0.768rem"
};
 const css=compileString('@use "EnderStyle" with ('+Object.entries(config).map(([key,value])=>'$config-'+key+': '+value).join(', ')+');',{loadPaths:[src]}).css;
 const normalized=css.replace(/,\s*/g,',');
 for(const [key,value] of Object.entries(config)){for(const token of value.split(/\s+/))assert.ok(normalized.includes(token),key+' missing '+token);}
});


test('dynamic application compositions expose effective Sass options',()=>{
 const src=fileURLToPath(new URL('../Src/Scss',import.meta.url));
 const config={
  "command-fallback-radius": "0.59rem",
  "command-fallback-padding": "0.543rem 0.743rem",
  "command-viewport-margin": "1.096rem",
  "command-head-gap": "0.599rem",
  "command-head-padding": "0.752rem 0.952rem",
  "command-title-size": "1.155rem",
  "command-body-padding": "0.708rem",
  "command-search-gap": "0.461rem",
  "command-search-margin": "0.664rem",
  "command-search-label-size": "0.992rem",
  "command-group-margin": "0.57rem",
  "command-group-title-margin": "0.423rem 0.223rem",
  "command-group-title-size": "0.926rem",
  "command-item-gap": "0.629rem",
  "command-item-radius": "0.482rem",
  "command-item-padding": "0.685rem 0.785rem",
  "command-compact-padding": "0.438rem 0.638rem",
  "context-gap": "0.591rem",
  "context-area-padding": "0.744rem 0.944rem",
  "context-area-radius": "0.647rem",
  "context-trigger-padding": "0.45rem 0.75rem",
  "context-trigger-radius": "0.553rem",
  "context-panel-padding": "0.456rem",
  "context-panel-radius": "0.609rem",
  "context-item-radius": "0.412rem",
  "context-item-padding": "0.565rem 0.765rem",
  "context-divider-margin": "0.468rem",
  "context-heading-size": "0.971rem",
  "context-heading-padding": "0.424rem 0.774rem",
  "context-compact-padding": "0.377rem 0.677rem",
  "empty-gap": "0.63rem",
  "empty-radius": "0.833rem",
  "empty-icon-radius": "0.786rem",
  "empty-icon-scale": "68%",
  "empty-title-size": "1.192rem",
  "empty-description-size": "1.07rem",
  "empty-description-width": "36.198rem",
  "empty-actions-gap": "0.651rem",
  "empty-actions-margin": "0.354rem",
  "empty-compact-padding": "0.857rem",
  "empty-compact-icon-size": "2.21rem",
  "empty-compact-gap": "0.513rem",
  "empty-horizontal-gap": "0.616rem 1.016rem",
  "stat-gap": "0.569rem",
  "stat-radius": "0.822rem",
  "stat-label-size": "1.1rem",
  "stat-detail-size": "1.028rem",
  "stat-trend-size": "1.081rem",
  "stat-compact-padding": "0.684rem 0.884rem",
  "stat-compact-value-size": "1.437rem",
  "stat-inline-gap": "0.64rem",
  "stat-icon-gap": "0.493rem 0.743rem",
  "stat-icon-size": "1.746rem",
  "stat-chart-width": "12.249rem",
  "stat-chart-height": "2.252rem",
  "reorder-item-gap": "0.705rem",
  "reorder-item-padding": "0.708rem 0.908rem",
  "reorder-item-radius": "0.711rem",
  "reorder-label-width": "7.264rem",
  "reorder-position-width": "1.867rem",
  "reorder-position-size": "1.07rem",
  "reorder-actions-gap": "0.523rem",
  "reorder-status-margin": "0.676rem",
  "reorder-status-size": "1.154rem",
  "reorder-compact-padding": "0.532rem 0.682rem",
  "reorder-horizontal-width": "10.285rem",
  "filter-controls-gap": "0.738rem",
  "filter-field-gap": "0.491rem",
  "filter-field-width": "11.294rem",
  "filter-count-size": "1.172rem",
  "filter-empty-padding": "0.9rem",
  "filter-empty-radius": "0.803rem",
  "bulk-toolbar-gap": "0.756rem 1.106rem",
  "bulk-toolbar-padding": "0.759rem 0.959rem",
  "bulk-toolbar-radius": "0.812rem",
  "bulk-check-height": "2.315rem",
  "bulk-count-size": "1.193rem",
  "bulk-transition": "0.471s",
  "bulk-selected-strength": "14%",
  "bulk-table-check-size": "1.527rem",
  "validation-summary-radius": "0.83rem",
  "validation-title-margin": "0.783rem",
  "validation-title-size": "1.336rem",
  "validation-list-indent": "1.489rem",
  "validation-list-gap": "0.542rem",
  "validation-link-padding": "0.495rem",
  "validation-link-height": "1.848rem",
  "validation-actions-gap": "0.851rem",
  "inline-edit-panel-gap": "0.804rem",
  "inline-edit-view-padding": "0.757rem 1.007rem",
  "inline-edit-view-radius": "0.81rem",
  "inline-edit-value-width": "8.363rem",
  "inline-edit-field-width": "10.366rem",
  "inline-edit-actions-gap": "0.769rem",
  "inline-edit-compact-padding": "0.622rem 0.872rem",
  "copy-toolbar-gap": "0.825rem 1.075rem",
  "copy-status-height": "1.578em",
  "copy-status-size": "1.256rem",
  "file-field-gap": "0.834rem",
  "file-field-selector-radius": "0.687rem",
  "file-field-selector-padding": "0.74rem 0.94rem",
  "file-field-selector-gap": "0.943rem",
  "file-field-list-gap": "0.746rem",
  "file-field-item-gap": "0.899rem",
  "file-field-item-radius": "0.802rem",
  "file-field-status-size": "1.28rem",
  "file-field-compact-padding": "0.658rem 0.808rem",
  "file-field-compact-width": "20.411rem",
  "repeat-row-gap": "0.864rem",
  "repeat-row-radius": "0.917rem",
  "repeat-compact-gap": "0.72rem",
  "repeat-compact-padding": "0.823rem",
  "repeat-actions-gap": "0.926rem",
  "repeat-status-size": "1.304rem"
};
 const css=compileString('@use "EnderStyle" with ('+Object.entries(config).map(([key,value])=>'$config-'+key+': '+value).join(', ')+');',{loadPaths:[src]}).css;
 for(const [key,value] of Object.entries(config)){for(const token of value.split(/\s+/))assert.ok(css.includes(token),key+' missing '+token);}
});

test('every copyable Sass guide example compiles and covers all public options',()=>{
 const src=fileURLToPath(new URL('../Src/Scss',import.meta.url));
 const pages=JSON.parse(readFileSync(new URL('../Site/pages.json',import.meta.url),'utf8'));
 const sections=pages['scss-guide.html'].sections.filter(section=>section[2]==='scss');
 const names=new Set();
 for(const [title,,language,source] of sections){
  assert.doesNotThrow(()=>compileString(source,{loadPaths:[src]}),title);
  for(const match of source.matchAll(/\$(?:config|grid)-[\w-]+(?=\s*:)/g))names.add(match[0]);
 }
 const directory=new URL('../Src/Scss/Configuration/Variables/',import.meta.url);
 const config=readdirSync(directory).filter(name=>name.endsWith('.scss')).sort().map(name=>readFileSync(new URL(name,directory),'utf8')).join('\n');
 const grid=readFileSync(new URL('../Src/Scss/Layout/_Grid.scss',import.meta.url),'utf8');
 const exported=new Set([...config.matchAll(/^\$([\w-]+):.*!default;/gm)].map(m=>'$config-'+m[1]));
 for(const m of grid.matchAll(/^\$([\w-]+):.*!default;/gm))exported.add('$grid-'+m[1]);
 assert.deepEqual([...exported].sort(),[...names].sort());
});

test('native scrollbars expose effective Sass colors, widths and rounding',()=>{
 const src=fileURLToPath(new URL('../Src/Scss',import.meta.url));
 const css=compileString('@use "EnderStyle" with ($config-scrollbar-thumb: #123456, $config-scrollbar-track: #654321, $config-scrollbar-hover: #abcdef, $config-scrollbar-size: 15px, $config-scrollbar-wide-size: 21px, $config-scrollbar-radius: 6px, $config-scrollbar-inset: 3px);',{loadPaths:[src]}).css;
 for(const pattern of [/--es-scrollbar-thumb, #123456/,/--es-scrollbar-track, #654321/,/--es-scrollbar-hover, #abcdef/,/--es-scrollbar-size, 15px/,/--es-scrollbar-size:\s*21px/,/--es-scrollbar-radius, 6px/,/--es-scrollbar-inset, 3px/])assert.match(css,pattern);
});

test('native dialog variants expose configurable small and large widths',()=>{
 const src=fileURLToPath(new URL('../Src/Scss',import.meta.url));
 const css=compileString('@use "EnderStyle" with ($config-dialog-small-width: 20rem, $config-dialog-large-width: 60rem);',{loadPaths:[src]}).css;
 assert.match(css,/\.es-dialog--sm\s*\{[^}]*--es-dialog-width:\s*20rem/);
 assert.match(css,/\.es-dialog--lg\s*\{[^}]*--es-dialog-width:\s*60rem/);
});

test('nested dropdown indentation is a public Sass option',()=>{
 const src=fileURLToPath(new URL('../Src/Scss',import.meta.url));
 const css=compileString('@use "EnderStyle" with ($config-dropdown-submenu-indent: 1.15rem);',{loadPaths:[src]}).css;
 assert.match(css,/margin-inline-start:\s*var\(--es-dropdown-submenu-indent, 1.15rem\)/);
});

test('numeric reorder field width is configurable through Sass',()=>{
 const src=fileURLToPath(new URL('../Src/Scss',import.meta.url));
 const css=compileString('@use "EnderStyle" with ($config-reorder-rank-width: 6rem);',{loadPaths:[src]}).css;
 assert.match(css,/inline-size:\s*var\(--es-reorder-rank-width, 6rem\)/);
});

test('scrollbar track and thumb radii can be configured independently',()=>{
 const src=fileURLToPath(new URL('../Src/Scss',import.meta.url));
 const css=compileString('@use "EnderStyle" with ($config-scrollbar-thumb-radius: 4px, $config-scrollbar-track-radius: 13px);',{loadPaths:[src]}).css;
 assert.match(css,/--es-scrollbar-track-radius, 13px/);
 assert.match(css,/--es-scrollbar-thumb-radius, var\(--es-scrollbar-radius, 4px\)/);
});

test('carousel background and border opacity can be configured independently through Sass',()=>{
 const src=fileURLToPath(new URL('../Src/Scss',import.meta.url));
 const css=compileString('@use "EnderStyle" with ($config-carousel-control-background-opacity: 50%, $config-carousel-control-border-opacity: 10%);',{loadPaths:[src]}).css;
 assert.match(css,/--es-carousel-control-background-opacity:\s*50%/);
 assert.match(css,/--es-carousel-control-border-opacity:\s*10%/);
});


test('calendar widths and radius are effective public Sass settings',()=>{
 const src=fileURLToPath(new URL('../Src/Scss',import.meta.url));
 const css=compileString('@use "EnderStyle" with ($config-calendar-gap: 1rem, $config-calendar-radius: 12px, $config-calendar-day-height: 3rem, $config-calendar-compact-day-height: 2rem);',{loadPaths:[src]}).css;
 for(const pattern of [/--es-calendar-gap:\s*1rem/,/--es-calendar-radius:\s*12px/,/--es-calendar-day-height:\s*3rem/,/\.es-calendar--compact\s*\{[^}]*--es-calendar-day-height:\s*2rem/])assert.match(css,pattern);
});


test('free text tag layout exposes all Sass settings',()=>{
 const src=fileURLToPath(new URL('../Src/Scss',import.meta.url));
 const css=compileString('@use "EnderStyle" with ($config-tag-input-gap: 1rem, $config-tag-input-radius: 12px, $config-tag-input-min-width: 13rem, $config-tag-input-compact-gap: .3rem);',{loadPaths:[src]}).css;
 for(const pattern of [/--es-tag-input-gap:\s*1rem/,/--es-tag-input-radius:\s*12px/,/--es-tag-input-min-width:\s*13rem/,/\.es-tag-input--compact\s*\{[^}]*--es-tag-input-gap:\s*0?\.3rem/])assert.match(css,pattern);
});


test('Kanban board layout exposes all Sass settings',()=>{
 const src=fileURLToPath(new URL('../Src/Scss',import.meta.url));
 const css=compileString('@use "EnderStyle" with ($config-kanban-gap: 1rem, $config-kanban-min-column: 17rem, $config-kanban-radius: 12px, $config-kanban-column-padding: 1.25rem, $config-kanban-compact-gap: .3rem);',{loadPaths:[src]}).css;
 for(const pattern of [/--es-kanban-gap:\s*1rem/,/--es-kanban-min-column:\s*17rem/,/--es-kanban-radius:\s*12px/,/--es-kanban-column-padding:\s*1\.25rem/,/\.es-kanban--compact\s*\{[^}]*--es-kanban-gap:\s*0?\.3rem/])assert.match(css,pattern);
});


test('numeric interval exposes effective Sass dimensions',()=>{
 const src=fileURLToPath(new URL('../Src/Scss',import.meta.url));
 const css=compileString('@use "EnderStyle" with ($config-interval-gap: 1rem, $config-interval-thumb-size: 24px, $config-interval-track-height: 7px, $config-interval-control-height: 40px, $config-interval-compact-thumb-size: 18px);',{loadPaths:[src]}).css;
 for(const pattern of [/--es-interval-gap:\s*1rem/,/--es-interval-thumb-size:\s*24px/,/--es-interval-track-height:\s*7px/,/--es-interval-control-height:\s*40px/,/\.es-interval--compact\s*\{[^}]*--es-interval-thumb-size:\s*18px/])assert.match(css,pattern);
});

test('table column visibility controls expose their native layout gap',()=>{
 const src=fileURLToPath(new URL('../Src/Scss',import.meta.url));
 const css=compileString('@use "EnderStyle" with ($config-table-columns-gap: 1.15rem);',{loadPaths:[src]}).css;
 assert.match(css,/--es-table-columns-gap, 1\.15rem/);
});

test('local pagination layout gap is publicly configurable',()=>{
 const src=fileURLToPath(new URL('../Src/Scss',import.meta.url));
 const css=compileString('@use "EnderStyle" with ($config-page-list-gap: 1.15rem);',{loadPaths:[src]}).css;
 assert.match(css,/--es-page-list-gap, 1\.15rem/);
});

test('resizable table column controls expose public native width control minimum',()=>{
 const src=fileURLToPath(new URL('../Src/Scss',import.meta.url));
 const css=compileString('@use "EnderStyle" with ($config-table-width-control-min: 9rem);',{loadPaths:[src]}).css;
 assert.match(css,/--es-table-width-control-min, 9rem/);
});
