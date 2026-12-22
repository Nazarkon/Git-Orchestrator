# BC Map: Git-Orchestrator

Стан на 2026-12-16, гілка `main` після feature-8 (інспектор) і feature-9 (генерація YAML).

Позначки: **є** - спирається на код; **план** - описано в `docs/specs/workflow-canvas-spec.md` і плані MVP, коду ще немає.

## 1. Тест на полісемію: `trigger`

| Де | Що означає | Поля |
| :--- | :--- | :--- |
| `src/workflow/types.ts:37` `TriggerConfig` | Правило, коли GitHub запускає workflow (`on:` у YAML) | `push`, `pullRequest`, `workflowDispatch`, `schedule` |
| `src/workflow/selectors.ts:19` вузол `type: 'trigger'`, малює `src/canvas/TriggerNode.tsx:19` | Картка на полотні | `id: '$trigger'`, `position`, `data`, `selected`, `deletable: false` |
| `src/workflow/selectors.ts:39` стрілка від `$trigger` | Уявний початок для job без залежностей | `id`, `source: '$trigger'`, `target`, `deletable: false`, `data.derived: true` |
| `src/workflow/graphToYaml.ts:15` `toTriggerObject` | Те саме правило, записане ключами YAML під `on:` | `push`, `pull_request`, `workflow_dispatch`, `schedule` |

Перше й четверте - одне значення з різними назвами полів. Друге і третє лише про малюнок: у YAML немає ні картки, ні цих стрілок.

**Рішення: розвести по BC, не перейменовувати.** У Workflow Authoring `trigger` означає `TriggerConfig` (у файлі - ключ `on:`), у Canvas - `TriggerNode`. Назви типів уже різні, проблема в розташуванні: вузли і стрілки Canvas будує `src/workflow/selectors.ts`, а `TRIGGER_NODE_ID`, `NodeId` і `layout` лежать у `src/workflow/types.ts`.

## 2. Події

Шини подій у коді немає. Подія тут - це успішна (або відхилена) зміна стану в Zustand, на яку реагують підписники.

| # | Подія | Де відбувається | BC |
| :--- | :--- | :--- | :--- |
| 1 | `JobAdded` | `src/workflow/graph.ts:35` `addJob` | Workflow Authoring |
| 2 | `JobRenamed` | `src/workflow/graph.ts:67` `renameJob` | Workflow Authoring |
| 3 | `JobRemoved` | `src/workflow/graph.ts:55` `removeJob` | Workflow Authoring |
| 4 | `StepAdded` | `src/workflow/graph.ts:94` `addStep` | Workflow Authoring |
| 5 | `StepUpdated` | `src/workflow/graph.ts:106` `updateStep` | Workflow Authoring |
| 6 | `StepRemoved` | `src/workflow/graph.ts:145` `removeStep` | Workflow Authoring |
| 7 | `DependencyAdded` | `src/workflow/graph.ts:167` `addDependency` | Workflow Authoring |
| 8 | `DependencyRejected` | `src/workflow/graph.ts:167` `addDependency`, гілки `fail` (цикл, залежність від себе) | Workflow Authoring |
| 9 | `DependencyRemoved` | `src/workflow/graph.ts:178` `removeDependency` | Workflow Authoring |
| 10 | `TriggerChanged` | `src/workflow/graph.ts:182` `setTrigger` | Workflow Authoring |
| 11 | `NodeMoved` | `src/workflow/graph.ts:189` `moveNode` | Canvas |
| 12 | `ElementSelected` | `src/workflow/useWorkflowStore.ts:100` `select` | не визначено |

Події 1, 3, 7-9, 11 і 12 запускає полотно. Події 2, 4-6 і 10 запускає інспектор; він також може викликати 9 і 12.

Дрібніші зміни (`updateJob`, `setStepKind`, `moveStep`, `setName`, `resetToSample`) не виписані, щоб не перевищити 12; усі належать Workflow Authoring.

**Поза списком, теж Workflow Authoring:** `YamlGenerated` (`src/workflow/graphToYaml.ts:56`) - функція є, але поки її викликають лише тести. `YamlCopied` і `YamlDownloaded` - план (Task 8).

### Подія без BC: `ElementSelected`

Вибір змінюють двоє: Canvas (клік по вузлу чи кроку) та інспектор (`src/inspector/JobForm.tsx:61`, `src/inspector/StepForm.tsx:35`). Зберігає його стор Workflow Authoring, а читають знову обидва. Сам стор теж змінює вибір: `addJob` вибирає новий job, `renameJob` оновлює вибраний id.

Водночас у workflow від вибору нічого не змінюється: він не потрапляє в YAML і не зберігатиметься. Це спільний стан екрана, а не факт предметної області. Окремий BC для нього зайвий, тому поки лишається у сторі.

## 3. Bounded Contexts

Групував за трьома питаннями: хто відповідає за правило, якою мовою про нього говорять, що змінюється разом.

| BC | Відповідає за | Мова | Чому змінюється | Стан |
| :--- | :--- | :--- | :--- | :--- |
| **Workflow Authoring** (ядро) | Коректність workflow: унікальні id, без циклів, щонайменше один крок і одна подія запуску; запис у правильний `.yml` | GitHub Actions | Підтримуємо нову можливість Actions | є, `src/workflow/` і `src/inspector/`; перегляд і завантаження YAML - план |
| **Canvas** | Як граф виглядає і як з ним взаємодіють мишею та клавіатурою | React Flow: вузли, стрілки | Змінюється UX або версія `@xyflow/react` | є, `src/canvas/` і частина `src/workflow/` |

BC два, а не 3-7, як радить завдання: третім був би YAML Export, але його вирішено не виділяти (розділ 7).

Що свідомо **не** BC:

- **YAML Export** (`src/workflow/graphToYaml.ts`, далі `src/preview/`): формат виводу Workflow Authoring, а не окремий контекст.
- **Інспектор** (`src/inspector/`): форми редагують `Job`, `Step` і `TriggerConfig`, а id перевіряють через `validateJobId` з Authoring. Свої перевірки в нього є, але вони про введення (однакові ключі `env`, порожній cron), а не про новий зміст. Це інтерфейс Authoring.
- **Автозбереження в `localStorage`** (Task 9): технічна деталь стору без власних термінів.

## 4. Спільний словник

**Workflow Authoring**

- **Workflow** (`WorkflowDoc`) - назва, тригер і набір jobs.
- **Job** - набір кроків на одному runner; його id є ключем у YAML, `name` - лише підпис.
- **Step** - або команда (`run`), або готова дія (`uses`), ніколи обидва.
- **Dependency** (`needs`) - «цей job чекає на той»; цикли заборонені.
- **Trigger** (`TriggerConfig`) - події GitHub, що запускають workflow.

**Canvas**

- **Node** - картка job або тригера на полотні.
- **Edge** - стрілка між картками; у job → job відповідає `needs`.
- **Derived edge** - стрілка від тригера до job без `needs`; обчислюється, не зберігається, не видаляється.
- **Layout** - координати карток; у YAML не потрапляє.

Один зв'язок між словниками: `Dependency` в Authoring і `Edge` у Canvas - це той самий факт двома мовами. У файл він записується як `needs:`.

## 5. BC Map

Стрілка йде від того, хто публікує подію, до того, хто її слухає.

```mermaid
flowchart LR
    Authoring["Workflow Authoring"]
    Canvas["Canvas"]

    Authoring -- "JobAdded, JobRenamed, JobRemoved" --> Canvas
    Authoring -- "StepAdded, StepUpdated, StepRemoved" --> Canvas
    Authoring -- "DependencyAdded, DependencyRemoved" --> Canvas
    Authoring -- "DependencyRejected" --> Canvas
    Authoring -- "TriggerChanged" --> Canvas
```

- Canvas слухає через `useFlowGraph` (`src/workflow/selectors.ts:59`). `DependencyRejected` він отримує як результат виклику і показує повідомлення (`src/canvas/useCanvasHandlers.ts:82`).
- Зворотної стрілки немає навмисно: Canvas **викликає команди** Authoring (`addJob`, `removeJob`, `addDependency`, `removeDependency`), а це не події.
- YAML на карті немає: це вивід Authoring, а не слухач. Перегляд (Task 8) читатиме той самий стор.
- `NodeMoved` не слухає ніхто поза Canvas, і YAML від перетягування картки не змінюється.
- Інспектора на карті немає: він частина Authoring, а не окремий слухач.

## 6. Будова кожного BC

### Workflow Authoring: простий поділ на папки, без domain/app/infra

Ця частина відповідає за сам workflow. У `src/workflow/` лежать дані й правила, наприклад «id не повторюються» і «залежності не утворюють кола». У `src/inspector/` лежать форми, через які користувач ці дані змінює.

Складніша будова зараз не потрібна з трьох причин:

- ентіті лише три: Workflow, Job і Step;
- код змінює одна людина;
- правила вже відділені від інтерфейсу: вони в окремих файлах `graph.ts` і `validation.ts`.

Якщо поділити це ще на domain, app та infra, папок стане більше, а користі не додасться. Повернутися до цього варто, коли з'явиться другий розробник або нове джерело даних, наприклад GitHub API чи імпорт YAML.

### Canvas: одна папка `src/canvas/`

Ця частина показує workflow на екрані: малює картки і стрілки та реагує на кліки й перетягування. Власних ентіті в неї немає, бо вона показує ті самі Job і Step з Workflow Authoring. Бізнес-правил теж немає: коли користувач з'єднує два jobs, Canvas лише передає запит, а чи можна їх з'єднати, вирішує Workflow Authoring. Тому однієї папки достатньо.

### Що виділити першим: Canvas

Його тека вже є, але межа протікає. `src/workflow/selectors.ts:2` імпортує типи `@xyflow/react`, тому ядро залежить від бібліотеки малювання, і її оновлення зачіпає `src/workflow/`.

1. Перенести `selectors.ts` у `src/canvas/`. Поза тестами його використовує тільки Canvas.
2. `layout` поки лишити в `WorkflowDoc`. `renameJob` і `removeJob` оновлюють його разом з jobs в одній операції; після перенесення Canvas мусив би сам слухати `JobRenamed` і `JobRemoved`, а для одного розробника це зайва складність.

### Де правило дублюється

Порожній `branches` прибирають двоє: інспектор (`src/inspector/TriggerForm.tsx:21`) і запис у YAML (`src/workflow/graphToYaml.ts:12`). Помилки тут немає, обидва місця всередині Authoring, але правилу вистачило б одного.

## 7. З чим я не погодився

**Claude запропонував:** виділити YAML Export в окремий BC. Аргументи: власні правила запису, і feature-9 додала генерацію, не змінивши жодного наявного файлу в `src/`.

**Моє рішення:** YAML Export не BC, він лишається частиною Workflow Authoring.

**Чому:** це лише формат виводу.
