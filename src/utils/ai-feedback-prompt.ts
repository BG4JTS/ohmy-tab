import {
  getExtensionVersion,
  type StorageAndPermissionsReport,
} from '@/components/debug/debug-diagnostics';
import { buildCompactDiagnosticsSummary } from '@/utils/feedback-builder';

export const AI_FEEDBACK_PROTOCOL_VERSION = 1;
export const AI_FEEDBACK_FENCE_TAG = 'omt-feedback';

export const AI_FEEDBACK_AREAS = [
  'Theme & Style Studio',
  'Wallpaper Engine & Showcase',
  'Bento Grid & Widgets',
  'OmniBar & Keyboard Shortcuts',
  'Onboarding, Help & i18n',
  'Developer Sandbox & Widget SDK',
  'Other',
] as const;

function detectBrowserFromSummary(summary: string): string {
  const match = summary.match(/^-\s+\*\*Browser\*\*:\s*(.+)$/m);
  return match?.[1]?.trim() || 'Unknown Chromium Browser';
}

export interface BuildAiFeedbackPromptOptions {
  locale: 'en-US' | 'zh-CN';
  storageReport?: StorageAndPermissionsReport | null;
  summary?: string;
}

/**
 * Generates a self-contained prompt that users can paste into any AI chat.
 * Contains only the strictly allowlisted sanitized environment summary.
 * Guides the AI to interview the user until the report is comprehensive,
 * then emit a single structured `omt-feedback` block for automatic parsing.
 */
export function buildAiFeedbackPrompt({
  locale,
  storageReport,
  summary: providedSummary,
}: BuildAiFeedbackPromptOptions): string {
  const version = `v${getExtensionVersion()}`;
  const summary = providedSummary ?? buildCompactDiagnosticsSummary(storageReport);
  const browser = detectBrowserFromSummary(summary);
  const areasList = AI_FEEDBACK_AREAS.join(' | ');

  if (locale === 'zh-CN') {
    return [
      '你是 OhMyTab 浏览器新标签页扩展的反馈整理助手。',
      '下面是我从扩展中导出的脱敏环境信息（不含任何网址、书签、搜索记录、API Key 或自定义 CSS）：',
      '',
      '```markdown',
      summary,
      '```',
      '',
      '## 你的工作流程（请严格遵守）',
      '1. 先听我描述遇到的问题、功能建议或疑问，判断属于哪一类：`bug`（故障）、`feature`（功能建议）还是 `question`（咨询/其他）。',
      '2. 在信息尚不完整时，**不要急着生成最终反馈**。请用简洁友好的中文分轮向我提问（每轮最多 2～3 个关键问题），直到你认为信息已经足够开发者直接定位问题或评估需求：',
      '   - 若是 `bug`：确认触发场景、具体复现步骤、预期行为 vs 实际表现、出现频率（必现/偶现）、是否开启特定主题/壁纸/小组件或近期变更。',
      '   - 若是 `feature`：确认所属模块、当前痛点与使用场景、期望交互/方案、可选补充说明。',
      '   - 若是 `question`：确认具体想了解的内容与已尝试过的操作。',
      '3. **隐私约束**：不要向我索要书签内容、个人网址、搜索历史、待办/笔记正文、API Key、扩展 ID 或包含隐私的截图。',
      '4. 当信息足够完整（或我说“可以生成了 / 总结吧”）时，请先用一句话确认核心结论，然后**严格只输出一个**带有 `omt-feedback` 标记的代码块，方便我直接复制到反馈系统自动解析填入表单：',
      '',
      `\`\`\`${AI_FEEDBACK_FENCE_TAG}`,
      '---',
      `omt_feedback_version: ${AI_FEEDBACK_PROTOCOL_VERSION}`,
      'type: bug | feature | question',
      'title: [Bug]: 简洁清晰的标题（若是 feature 用 [Feature]: ，若是 question 用 [Question]: ）',
      `area: ${areasList}`,
      'severity: low | normal | high | critical',
      `version: ${version}`,
      `browser: ${browser}`,
      'labels: bug, triage',
      '---',
      '（若 type 为 bug，使用下面三个标题）',
      '### Steps to Reproduce',
      '1. ...',
      '',
      '### Expected Behavior',
      '...',
      '',
      '### Actual Behavior',
      '...',
      '',
      '（若 type 为 feature，改用：### Problem or Motivation / ### Proposed Solution / ### Additional Context）',
      '（若 type 为 question，改用：### Description）',
      '',
      '### Sanitized Environment',
      summary,
      '```',
      '',
      '格式规则：',
      '- `---` 之间保持单行 `key: value`（不要加引号、不要写 JSON）。',
      '- `area` 必须严格从上面的英文枚举值中选一个；`labels` 按类型填写（bug 用 `bug, triage`，feature 用 `enhancement, triage`，question 用 `triage`）；`severity` 仅在 bug 时保留。',
      '- `### Sanitized Environment` 原样保留上面的脱敏信息，不要编造或删减。',
      '- 代码块内使用上述标准英文小节标题（方便解析器 100% 自动识别），小节正文内容请使用中文。',
      '',
      '现在请先简单打招呼，并问我遇到了什么问题或有什么想法。',
    ].join('\n');
  }

  return [
    'You are a feedback-intake assistant for the OhMyTab browser New Tab extension.',
    'Below is my sanitized environment summary exported from the extension (contains zero URLs, bookmarks, search history, API keys, or custom CSS):',
    '',
    '```markdown',
    summary,
    '```',
    '',
    '## Instructions (Follow Strictly)',
    '1. Listen to my description and classify it as `bug`, `feature`, or `question`.',
    '2. Do **not** generate the final report too early. Ask concise follow-up questions (at most 2-3 per turn) until you have enough detail for a maintainer to reproduce the issue or evaluate the request:',
    '   - For `bug`: trigger context, step-by-step reproduction, expected vs. actual behavior, frequency (always/intermittent), and relevant theme/wallpaper/widget settings.',
    '   - For `feature`: relevant module, current pain point / use case, desired behavior/solution, and optional context.',
    '   - For `question`: exact question and what I have already tried.',
    '3. **Privacy rule**: Never ask for bookmarks, personal URLs, search history, notes/todos content, API keys, extension IDs, or screenshots containing personal data.',
    '4. Once information is complete (or when I say "ready / generate it"), summarize briefly and output **exactly one** fenced `omt-feedback` block so I can paste it directly into the Feedback Portal for auto-parsing:',
    '',
    `\`\`\`${AI_FEEDBACK_FENCE_TAG}`,
    '---',
    `omt_feedback_version: ${AI_FEEDBACK_PROTOCOL_VERSION}`,
    'type: bug | feature | question',
    'title: [Bug]: Concise title (use [Feature]: or [Question]: accordingly)',
    `area: ${areasList}`,
    'severity: low | normal | high | critical',
    `version: ${version}`,
    `browser: ${browser}`,
    'labels: bug, triage',
    '---',
    '(For type: bug, use these three headings)',
    '### Steps to Reproduce',
    '1. ...',
    '',
    '### Expected Behavior',
    '...',
    '',
    '### Actual Behavior',
    '...',
    '',
    '(For type: feature, use: ### Problem or Motivation / ### Proposed Solution / ### Additional Context)',
    '(For type: question, use: ### Description)',
    '',
    '### Sanitized Environment',
    summary,
    '```',
    '',
    'Format rules:',
    '- Keep the frontmatter between `---` as flat single-line `key: value` entries (no quotes, no JSON).',
    '- Pick `area` strictly from the exact enum values above; set `labels` by type (`bug, triage` for bug, `enhancement, triage` for feature, `triage` for question); include `severity` only for bugs.',
    '- Keep `### Sanitized Environment` verbatim from above without inventing or stripping fields.',
    '- Use the exact English section headings above for reliable auto-parsing.',
    '',
    'Please greet me briefly and ask what issue, idea, or question I have.',
  ].join('\n');
}
