#!/usr/bin/env node
/**
 * picasso — Meta Astryx 100% Pure UI Static Validator
 *
 * Zero-dependency Node.js (ESM) harness that enforces Astryx-only UI rules:
 *  - NO_RAW_HTML_UI: Disallows raw HTML UI elements (div, button, input, table, ...)
 *  - NO_INLINE_STYLE: Disallows inline JSX style={{ ... }}
 *  - NO_HARDCODED_COLOR: Disallows standalone #hex / rgb() / hsl() outside var(--color-*, fallback)
 *  - INVALID_ASTRYX_IMPORT: Verifies @astryxdesign/core/* subpath exports
 *  - VIRTUALIZED_TABLE_RENDER_CELL: Flags useTableRowsVirtualization + renderCell conflict
 *  - LEGACY_CLASSNAME_USAGE / NON_ASTRYX_CSS_IMPORT / NESTED_CARD: Refactoring & design quality warnings
 *  - MISSING_THEME_WRAPPER / MISSING_ASTRYX_CSS: Verifies app root setup (unless --component-only)
 *
 * Usage:
 *   node scripts/validate_astryx.mjs <target-file-or-dir> [--json] [--component-only]
 */

import fs from 'node:fs';
import path from 'node:path';

const IGNORED_DIRS = new Set([
  'node_modules',
  'dist',
  'build',
  '.git',
  '.next',
  '.vite',
  'coverage',
]);

const FORBIDDEN_HTML_TAGS = new Set([
  'div',
  'span',
  'button',
  'input',
  'select',
  'option',
  'textarea',
  'table',
  'thead',
  'tbody',
  'tfoot',
  'tr',
  'th',
  'td',
  'a',
  'p',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'hr',
  'ul',
  'ol',
  'li',
  'form',
  'label',
  'header',
  'footer',
  'aside',
  'main',
  'nav',
  'section',
  'pre',
  'code',
  'blockquote',
  'progress',
  'dialog',
]);

const TAG_SUGGESTIONS = {
  div: 'VStack / HStack / Grid / Card / Section / ScrollableArea',
  span: 'Text / Badge / StatusDot / Token',
  button: 'Button / IconButton / ToggleButton',
  input: 'TextInput / NumberInput / CheckboxInput / DateInput / FileInput',
  select: 'Selector / MultiSelector / ComplexSelector',
  option: 'Selector options prop / SelectorOption',
  textarea: 'TextArea',
  table: 'Table (@astryxdesign/core/Table)',
  thead: 'TableHeader',
  tbody: 'TableBody',
  tfoot: 'TableFooter',
  tr: 'TableRow',
  th: 'TableHeaderCell',
  td: 'TableCell',
  a: 'Link (@astryxdesign/core/Link)',
  p: 'Text',
  h1: 'Heading level={1}',
  h2: 'Heading level={2}',
  h3: 'Heading level={3}',
  h4: 'Heading level={4}',
  h5: 'Heading level={5}',
  h6: 'Heading level={6}',
  hr: 'Divider',
  ul: 'List / MetadataList',
  ol: 'List / Stepper',
  li: 'ListItem / MetadataListItem',
  form: 'FormLayout',
  label: 'FieldLabel / component label prop',
  header: 'TopNav / LayoutHeader / DialogHeader / DrawerHeader',
  footer: 'LayoutFooter',
  aside: 'SideNav / LayoutPanel',
  main: 'AppShell / LayoutContent',
  nav: 'TopNav / SideNav / Breadcrumbs / TabList',
  section: 'Section / Card',
  pre: 'CodeBlock',
  code: 'Code / CodeBlock',
  blockquote: 'Blockquote',
  progress: 'ProgressBar',
  dialog: 'Dialog / AlertDialog / Drawer',
};

const VALID_ASTRYX_CORE_SUBPATHS = new Set([
  'reset.css',
  'astryx.css',
  'tailwind-theme.css',
  'BaseProps',
  'naming',
  'theme',
  'theme/tokens',
  'theme/tokens.stylex',
  'theme/dataTokens.stylex',
  'theme/syntax',
  'hooks',
  'i18n',
  'utils',
  'AlertDialog',
  'AppShell',
  'AspectRatio',
  'Avatar',
  'AvatarGroup',
  'Badge',
  'Banner',
  'Blockquote',
  'BottomSheet',
  'Breadcrumbs',
  'Button',
  'ButtonGroup',
  'Calendar',
  'Calendar/utils',
  'Card',
  'Carousel',
  'Center',
  'Chat',
  'CheckboxInput',
  'CheckboxList',
  'Citation',
  'ClickableCard',
  'Code',
  'CodeBlock',
  'CodeBlock/languages/dockerfile',
  'CodeBlock/languages/graphql',
  'CodeBlock/languages/java',
  'CodeBlock/languages/lua',
  'CodeBlock/languages/objective-c',
  'CodeBlock/languages/powershell',
  'CodeBlock/languages/ruby',
  'CodeBlock/languages/thrift',
  'CodeBlock/languages/toml',
  'Collapsible',
  'CommandPalette',
  'ComplexSelector',
  'ContextMenu',
  'DateInput',
  'DateRangeInput',
  'DateTimeInput',
  'Dialog',
  'Divider',
  'Drawer',
  'DropdownMenu',
  'EmptyState',
  'Field',
  'FieldStatus',
  'FileInput',
  'FormLayout',
  'Grid',
  'HStack',
  'Heading',
  'HoverCard',
  'Icon',
  'IconButton',
  'Indicator',
  'InfoTip',
  'InputGroup',
  'InteractiveRoleContext',
  'Item',
  'Kbd',
  'Layer',
  'Layout',
  'Lightbox',
  'Link',
  'List',
  'Markdown',
  'Markdown/parser',
  'Markdown/plugin-renderer',
  'Markdown/plugins',
  'Markdown/remark',
  'Markdown/utils',
  'MetadataList',
  'MobileNav',
  'MoreMenu',
  'MultiSelector',
  'NavIcon',
  'NavMenu',
  'NumberInput',
  'Outline',
  'OverflowList',
  'Overlay',
  'Pagination',
  'Popover',
  'PowerSearch',
  'PowerSearch/utils',
  'ProgressBar',
  'RadioList',
  'Resizable',
  'Resizable/utils',
  'ScrollableArea',
  'Section',
  'SegmentedControl',
  'SelectableCard',
  'Selector',
  'Selector/utils',
  'SideNav',
  'SizeContext',
  'Skeleton',
  'Slider',
  'SnapPaging',
  'Spinner',
  'Stack',
  'StatusDot',
  'Stepper',
  'Switch',
  'TabList',
  'Table',
  'Table/utils',
  'Text',
  'TextArea',
  'TextInput',
  'Thumbnail',
  'TimeInput',
  'Timer',
  'Timestamp',
  'Toast',
  'ToggleButton',
  'Token',
  'Tokenizer',
  'Toolbar',
  'Tooltip',
  'TopNav',
  'TreeList',
  'Typeahead',
  'Typeahead/utils',
  'VStack',
  'VisuallyHidden',
]);

function walkFiles(targetPath) {
  const stat = fs.statSync(targetPath);
  if (stat.isFile()) {
    return [targetPath];
  }
  const results = [];
  for (const entry of fs.readdirSync(targetPath, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (IGNORED_DIRS.has(entry.name)) continue;
      results.push(...walkFiles(path.join(targetPath, entry.name)));
    } else if (/\.(tsx|jsx|css)$/i.test(entry.name)) {
      results.push(path.join(targetPath, entry.name));
    }
  }
  return results;
}

/**
 * Strip JS/TS block comments, single-line comments, and quoted string literals
 * on a per-line basis while preserving line numbers so JSX tag scanning has no
 * false positives on strings like `target.closest('input[type="checkbox"]')`.
 */
function sanitizeCodeForJsxScan(source) {
  const lines = source.split(/\r?\n/);
  const sanitized = [];
  let inBlockComment = false;

  for (const rawLine of lines) {
    let out = '';
    let i = 0;
    let quote = null;

    while (i < rawLine.length) {
      const ch = rawLine[i];
      const next = rawLine[i + 1];

      if (inBlockComment) {
        if (ch === '*' && next === '/') {
          inBlockComment = false;
          out += '  ';
          i += 2;
        } else {
          out += ' ';
          i += 1;
        }
        continue;
      }

      if (quote) {
        if (ch === '\\') {
          out += '  ';
          i += 2;
        } else if (ch === quote) {
          quote = null;
          out += ' ';
          i += 1;
        } else {
          out += ' ';
          i += 1;
        }
        continue;
      }

      if (ch === '/' && next === '*') {
        inBlockComment = true;
        out += '  ';
        i += 2;
        continue;
      }

      if (ch === '/' && next === '/') {
        break;
      }

      if (ch === "'" || ch === '"' || ch === '`') {
        quote = ch;
        out += ' ';
        i += 1;
        continue;
      }

      out += ch;
      i += 1;
    }

    sanitized.push(out);
  }

  return sanitized;
}

function hasAllowDirective(rawLines, lineIndex) {
  const current = rawLines[lineIndex] ?? '';
  const prev = lineIndex > 0 ? rawLines[lineIndex - 1] : '';
  return /@astryx-allow\s*:/.test(current) || /@astryx-allow\s*:/.test(prev);
}

function stripCssVarFallbacks(line) {
  // Allow official Astryx token fallback syntax: var(--color-..., #0171E3) or var(--color-..., rgba(...))
  return line.replace(
    /var\(\s*--[a-zA-Z0-9_-]+\s*,\s*(?:#[0-9a-fA-F]{3,8}|(?:rgba?|hsla?)\([^)]*\))\s*\)/g,
    'var(--token)'
  );
}

function validateTsxFile(filePath, issues) {
  const raw = fs.readFileSync(filePath, 'utf8');
  const rawLines = raw.split(/\r?\n/);
  const cleanLines = sanitizeCodeForJsxScan(raw);

  // 1. Track @astryx-allow directives transparently as INFO
  rawLines.forEach((line, idx) => {
    const allowMatch = line.match(/@astryx-allow\s*:\s*(.+)$/);
    if (allowMatch) {
      issues.push({
        severity: 'INFO',
        code: 'ALLOW_OVERRIDE_USED',
        file: filePath,
        line: idx + 1,
        message: `명시적 예외 주석 사용: ${allowMatch[1].trim()}`,
      });
    }
  });

  // 2. Check @astryxdesign/core/* imports
  const importRegex = /from\s+['"]@astryxdesign\/core\/([^'"]+)['"]/g;
  rawLines.forEach((line, idx) => {
    let match;
    while ((match = importRegex.exec(line)) !== null) {
      const subpath = match[1];
      const isValid =
        VALID_ASTRYX_CORE_SUBPATHS.has(subpath) ||
        subpath.endsWith('.stylex') ||
        subpath.startsWith('locales/');
      if (!isValid) {
        issues.push({
          severity: 'ERROR',
          code: 'INVALID_ASTRYX_IMPORT',
          file: filePath,
          line: idx + 1,
          message: `존재하지 않는 @astryxdesign/core 서브경로입니다: '@astryxdesign/core/${subpath}'`,
        });
      }
    }
    importRegex.lastIndex = 0;
  });

  // 3. Scan each line for Raw HTML UI tags, inline style={{}}, and hardcoded colors
  const tagRegex = /<([a-z][a-z0-9]*)(?=[\s/>]|$)/g;
  const colorRegex = /(?:#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?)\s*\()/g;

  cleanLines.forEach((cleanLine, idx) => {
    const rawLine = rawLines[idx];
    const allowed = hasAllowDirective(rawLines, idx);

    // Raw HTML tags in JSX (ignore closing tags </...>, already excluded by `<([a-z]...)`)
    let tagMatch;
    while ((tagMatch = tagRegex.exec(cleanLine)) !== null) {
      const tag = tagMatch[1];
      // Skip TypeScript generic assertions / type params like `as HTMLDivElement` or `Record<string, ...>`
      const before = cleanLine.slice(0, tagMatch.index);
      if (/[A-Za-z0-9_$\]]\s*$/.test(before)) continue;

      if (FORBIDDEN_HTML_TAGS.has(tag) && !allowed) {
        const hint = TAG_SUGGESTIONS[tag] ?? '대응하는 @astryxdesign/core 컴포넌트';
        issues.push({
          severity: 'ERROR',
          code: 'NO_RAW_HTML_UI',
          file: filePath,
          line: idx + 1,
          message: `Raw HTML <${tag}> 사용 금지 → Astryx 컴포넌트(${hint})로 교체하세요.`,
        });
      }
    }
    tagRegex.lastIndex = 0;

    // Inline JSX style={{ ... }}
    if (/\bstyle\s*=\s*\{\s*\{/.test(cleanLine) && !allowed) {
      issues.push({
        severity: 'ERROR',
        code: 'NO_INLINE_STYLE',
        file: filePath,
        line: idx + 1,
        message: '인라인 style={{ ... }} 금지 → Astryx 컴포넌트 props 또는 StyleX xstyle={styles.*}를 사용하세요.',
      });
    }

    // Hardcoded color literals (outside comments and outside var(--token, #fallback))
    const trimmed = rawLine.trim();
    if (!trimmed.startsWith('//') && !trimmed.startsWith('*') && !allowed) {
      const noComment = rawLine.replace(/\/\/.*$/, '');
      const noFallback = stripCssVarFallbacks(noComment);
      if (colorRegex.test(noFallback)) {
        issues.push({
          severity: 'ERROR',
          code: 'NO_HARDCODED_COLOR',
          file: filePath,
          line: idx + 1,
          message: '하드코딩 색상(#hex / rgb / hsl) 금지 → Astryx 시맨틱 토큰(var(--color-*))을 사용하세요.',
        });
      }
      colorRegex.lastIndex = 0;
    }
  });

  // 4. Virtualized Table + renderCell conflict check
  const hasVirtualization = /\buseTableRowsVirtualization\b/.test(raw);
  const renderCellLineIdx = rawLines.findIndex((line, idx) => {
    const clean = cleanLines[idx];
    return /\brenderCell\s*:/.test(clean) && !hasAllowDirective(rawLines, idx);
  });
  if (hasVirtualization && renderCellLineIdx !== -1) {
    issues.push({
      severity: 'ERROR',
      code: 'VIRTUALIZED_TABLE_RENDER_CELL',
      file: filePath,
      line: renderCellLineIdx + 1,
      message:
        'useTableRowsVirtualization 사용 파일에 renderCell이 감지되었습니다. 가상화가 해제되므로 순수 데이터 컬럼을 유지하거나 예외 사유(@astryx-allow)를 명시하세요.',
    });
  }

  // 5. stylex.create() without Vite StyleX compiler plugin -> runtime white-screen crash!
  const stylexCreateIdx = cleanLines.findIndex(
    (clean, idx) =>
      /\bstylex\.create\s*\(/.test(clean) && !hasAllowDirective(rawLines, idx)
  );
  if (stylexCreateIdx !== -1) {
    let dir = path.dirname(filePath);
    let viteConfigContent = null;
    for (let depth = 0; depth < 5; depth++) {
      for (const cfgName of [
        'vite.config.ts',
        'vite.config.mts',
        'vite.config.js',
        'vite.config.mjs',
      ]) {
        const candidate = path.join(dir, cfgName);
        if (fs.existsSync(candidate)) {
          viteConfigContent = fs.readFileSync(candidate, 'utf8');
          break;
        }
      }
      if (viteConfigContent !== null) break;
      const parent = path.dirname(dir);
      if (parent === dir) break;
      dir = parent;
    }

    if (viteConfigContent !== null && !/stylex/i.test(viteConfigContent)) {
      issues.push({
        severity: 'ERROR',
        code: 'STYLEX_WITHOUT_COMPILER_PLUGIN',
        file: filePath,
        line: stylexCreateIdx + 1,
        message:
          'vite.config에 @stylexjs/unplugin 설정 없이 stylex.create()를 호출하면 브라우저 런타임 흰 화면 크래시가 발생합니다. VStack/HStack의 height="100%" minHeight={0}, StackItem size="fill" 등 Astryx 네이티브 prop을 사용하세요.',
      });
    }
  }

  // 6. Invalid/non-existent Astryx token in useTheme().token(...) -> black Canvas fallback bug
  const invalidTokens = [
    '--color-background-wash',
    '--color-surface',
    '--color-surface-elevated',
  ];
  rawLines.forEach((line, idx) => {
    const allowed = hasAllowDirective(rawLines, idx);
    if (allowed) return;
    for (const badToken of invalidTokens) {
      if (line.includes(`token('${badToken}')`) || line.includes(`token("${badToken}")`)) {
        issues.push({
          severity: 'ERROR',
          code: 'INVALID_ASTRYX_TOKEN',
          file: filePath,
          line: idx + 1,
          message: `존재하지 않는 Astryx 토큰 '${badToken}'을 token()에 전달했습니다. Canvas/SVG가 검은색으로 렌더링되므로 '--color-background-surface' 또는 '--color-background-body'를 사용하세요.`,
        });
      }
    }

    if (/\b(?:gap|padding|paddingInline|paddingBlock)\s*=\s*\{\s*2\.5\s*\}/.test(cleanLines[idx])) {
      issues.push({
        severity: 'ERROR',
        code: 'INVALID_SPACING_STEP',
        file: filePath,
        line: idx + 1,
        message: 'Astryx SpacingStep은 0, 0.5, 1, 1.5, 2, 3, 4, 5, 6, 8, 10만 허용합니다 (2.5 사용 불가).',
      });
    }
  });

  // 7. Refactoring & design quality warnings (legacy className, non-Astryx CSS imports, nested Cards)
  let cardDepth = 0;
  rawLines.forEach((rawLine, idx) => {
    const cleanLine = cleanLines[idx];
    const allowed = hasAllowDirective(rawLines, idx);

    // 7a. Legacy className="..." (Tailwind / old CSS classes left over during refactoring)
    if (/\bclassName\s*=/.test(cleanLine) && !allowed) {
      issues.push({
        severity: 'WARNING',
        code: 'LEGACY_CLASSNAME_USAGE',
        file: filePath,
        line: idx + 1,
        message:
          'JSX에 className이 감지되었습니다. 리팩토링 시 레거시 CSS/Tailwind 클래스를 제거하고 Astryx 컴포넌트 props로 레이아웃을 구성하세요.',
      });
    }

    // 7b. Non-Astryx CSS imports (e.g. legacy App.css, styles.css, module.css)
    const cssImportMatch = rawLine.match(/^\s*import\s+(?:.+?\s+from\s+)?['"]([^'"]+\.css)['"]/);
    if (cssImportMatch && !allowed) {
      const cssPath = cssImportMatch[1];
      const isAllowedCss =
        cssPath.startsWith('@astryxdesign/') ||
        /(?:^|\/)(?:index|theme|fonts)\.css$/i.test(cssPath);
      if (!isAllowedCss) {
        issues.push({
          severity: 'WARNING',
          code: 'NON_ASTRYX_CSS_IMPORT',
          file: filePath,
          line: idx + 1,
          message: `레거시/커스텀 CSS import('${cssPath}')가 감지되었습니다. Astryx 스타일과 충돌할 수 있으므로 제거하고 Astryx 컴포넌트 props와 토큰을 사용하세요.`,
        });
      }
    }

    // 7c. Nested Card detection ("Card Soup" anti-pattern)
    const cardTokenRegex = /<(\/?)(?:Card|ClickableCard|SelectableCard)(?=[\s/>]|$)/g;
    let cardMatch;
    while ((cardMatch = cardTokenRegex.exec(cleanLine)) !== null) {
      const isClosing = cardMatch[1] === '/';
      const tail = cleanLine.slice(cardMatch.index);
      const isSelfClosing = /^<[^>]*\/>/.test(tail);
      if (isClosing) {
        cardDepth = Math.max(0, cardDepth - 1);
      } else if (!isSelfClosing) {
        if (cardDepth >= 1 && !allowed) {
          issues.push({
            severity: 'WARNING',
            code: 'NESTED_CARD',
            file: filePath,
            line: idx + 1,
            message:
              'Card 내부에 Card가 중첩되었습니다(Card Soup). 내부 영역은 VStack/HStack, Divider, MetadataList, Section 등으로 Surface 위계를 정리하세요.',
          });
        }
        cardDepth += 1;
      }
    }
  });
}

function validateCssFile(filePath, issues) {
  const raw = fs.readFileSync(filePath, 'utf8');
  const rawLines = raw.split(/\r?\n/);
  const colorRegex = /(?:#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?)\s*\()/;

  rawLines.forEach((line, idx) => {
    const trimmed = line.trim();
    if (trimmed.startsWith('/*') || trimmed.startsWith('*') || trimmed.startsWith('//')) {
      return;
    }
    const allowed = hasAllowDirective(rawLines, idx);
    const noFallback = stripCssVarFallbacks(line);

    if (colorRegex.test(noFallback) && !allowed) {
      issues.push({
        severity: 'ERROR',
        code: 'NO_HARDCODED_COLOR',
        file: filePath,
        line: idx + 1,
        message: 'CSS 내 하드코딩 색상 금지 → Astryx 시맨틱 토큰(var(--color-*))을 사용하세요.',
      });
    }

    if (/\[data-theme\s*=\s*['"]dark['"]\]/.test(line) && !allowed) {
      issues.push({
        severity: 'WARNING',
        code: 'MANUAL_DARK_THEME_OVERRIDE',
        file: filePath,
        line: idx + 1,
        message: '[data-theme="dark"] 수동 분기 대신 Astryx 시맨틱 토큰(var(--color-*)) 사용을 권장합니다.',
      });
    }
  });
}

function validateProjectRootChecks(files, issues) {
  const appFile = files.find((f) => /^App\.(tsx|jsx)$/i.test(path.basename(f)));
  if (appFile) {
    const content = fs.readFileSync(appFile, 'utf8');
    if (!/<Theme\b/.test(content) || !/@astryxdesign\/core\/theme/.test(content)) {
      issues.push({
        severity: 'ERROR',
        code: 'MISSING_THEME_WRAPPER',
        file: appFile,
        line: 1,
        message: 'App 루트에 @astryxdesign/core/theme의 <Theme theme={...}> 래핑이 필요합니다.',
      });
    }
  }

  const indexCss = files.find((f) => /^index\.css$/i.test(path.basename(f)));
  if (indexCss) {
    const content = fs.readFileSync(indexCss, 'utf8');
    if (!content.includes('@astryxdesign/core/reset.css')) {
      issues.push({
        severity: 'ERROR',
        code: 'MISSING_ASTRYX_CSS',
        file: indexCss,
        line: 1,
        message: "index.css에 `@import '@astryxdesign/core/reset.css';`가 누락되었습니다.",
      });
    }
    if (!content.includes('@astryxdesign/core/astryx.css')) {
      issues.push({
        severity: 'ERROR',
        code: 'MISSING_ASTRYX_CSS',
        file: indexCss,
        line: 1,
        message: "index.css에 `@import '@astryxdesign/core/astryx.css';`가 누락되었습니다.",
      });
    }
  }
}

function main() {
  const args = process.argv.slice(2);
  const flags = new Set(args.filter((a) => a.startsWith('--')));
  const positional = args.filter((a) => !a.startsWith('--'));

  if (positional.length === 0 || flags.has('--help') || flags.has('-h')) {
    console.log(
      'Usage: node scripts/validate_astryx.mjs <target-file-or-dir> [--json] [--component-only]'
    );
    process.exit(positional.length === 0 ? 1 : 0);
  }

  const target = path.resolve(positional[0]);
  if (!fs.existsSync(target)) {
    console.error(`[ERROR] 대상 경로를 찾을 수 없습니다: ${target}`);
    process.exit(1);
  }

  const files = walkFiles(target);
  const issues = [];

  for (const file of files) {
    if (/\.(tsx|jsx)$/i.test(file)) {
      validateTsxFile(file, issues);
    } else if (/\.css$/i.test(file)) {
      validateCssFile(file, issues);
    }
  }

  if (!flags.has('--component-only')) {
    validateProjectRootChecks(files, issues);
  }

  const errors = issues.filter((i) => i.severity === 'ERROR');
  const warnings = issues.filter((i) => i.severity === 'WARNING');
  const infos = issues.filter((i) => i.severity === 'INFO');

  if (flags.has('--json')) {
    console.log(
      JSON.stringify(
        {
          target,
          filesScanned: files.length,
          summary: {
            errors: errors.length,
            warnings: warnings.length,
            infos: infos.length,
            passed: errors.length === 0,
          },
          issues,
        },
        null,
        2
      )
    );
  } else {
    console.log(`=== picasso Astryx Purity Validator ===`);
    console.log(`Target: ${target}`);
    console.log(`Scanned files: ${files.length}`);
    console.log(
      `Result: ${errors.length === 0 ? 'PASS' : 'FAIL'} (ERROR: ${errors.length}, WARNING: ${warnings.length}, INFO: ${infos.length})`
    );
    if (issues.length > 0) {
      console.log('');
      for (const issue of issues) {
        const rel = path.relative(process.cwd(), issue.file);
        console.log(
          `[${issue.severity}] ${issue.code} ${rel}:${issue.line} - ${issue.message}`
        );
      }
    }
  }

  process.exit(errors.length === 0 ? 0 : 1);
}

main();
