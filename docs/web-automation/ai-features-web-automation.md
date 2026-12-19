---
seo_description: "Use LLM-powered BELLATRIX C# features in web tests: find elements by prompt, AI assertions, self-healing locators and smart failure analysis."
layout: default
title:  "AI Features in Web Automation"
excerpt: "Learn how to use the advanced LLM-powered BELLATRIX features such as element finding by prompt, assertions, self-healing, and smart failure analysis."
date:   2025-05-28 17:00:00 +0300
parent: web-automation
permalink: /web-automation/ai-features/
anchors:  
  overview: Overview  
  element-finding-by-prompt: Element Finding by Prompt  
  assertbyprompt-and-validatebyprompt: AI Assertions and Validations  
  native-self-healing-via-llm: Native Self-Healing via LLM  
  smart-ai-analysis-via-llm: Smart AI Analysis  
  configuration-and-settings: Configuration and Settings  
  troubleshooting--examples: Troubleshooting & Examples  
  shadow-dom-support: Shadow DOM Support  
---

Overview
--------
BELLATRIX introduces four advanced AI-powered features for web automation using LLMs:

- **Element Finding by Prompt**: Locate elements using natural language instructions.
- **AssertByPrompt / ValidateByPrompt**: Perform assertions and validations using descriptive instructions.
- **Native Self-Healing via LLM**: Automatic healing of broken tests when the UI changes.
- **Smart AI Analysis**: Automated root cause analysis, evidence comparison, and failure diagnostics with BDD logging and page snapshots.

These capabilities drastically reduce test maintenance, increase test reliability, and enable true prompt-driven automation for any web application.

Element Finding by Prompt
--------
BELLATRIX allows you to locate web elements directly by describing them in natural language. This enables dynamic and resilient tests, without brittle hardcoded locators.

**Example Usage:**
```csharp
// Find by prompt – human-style instruction:
var addToCart = driver.FindElementByPrompt("find Add to cart anchor under 'Falcon 9' item");
addToCart.Click();

// Fallback to locator cache and self-healing
var checkbox = driver.FindElementByPrompt("find out of stock checkbox label under in stock, two elements are returned return the second one");
checkbox.Click();
```

**How it works** (BELLATRIX Selenium and BELLATRIX Playwright):
- The framework queries the vector database for known PageObject summaries and tries to map your prompt to a known locator.
- If no known locator is found, or if it fails, BELLATRIX checks the locator cache. The candidates cached for the same project, page and instruction are checked on the live page again, and no model is called when one of them still works.
- Otherwise the LLM gets a snapshot of the page and proposes the locators of the element. The first candidate that passes the checks below is used and cached.

**The lines snapshot**
The LLM does not get the full DOM. It gets a snapshot with one line for each visible element of the page. A line has a reference (such as `n12`) and the attributes that identify the element: `data-testid`, `aria-label`, `role`, `name`, `placeholder`, a static `id`, readable classes, and its text. Generated ids, classes and hashes are already removed. An element inside a shadow root is marked with its shadow hosts (`[S:host>host]`).

**Ranked locator candidates**
The model answers with the reference of the line it chose and up to 3 locator candidates for that element, best first:
1. CSS on `data-testid`, `data-test` or `data-qa`.
2. CSS on the role or the `aria-label`, and on other stable attributes such as a static id, name, placeholder or type.
3. Other CSS.
4. XPath, last.

For an element in a shadow root the candidates are CSS only, together with the selectors of its shadow hosts.

**Live validation**
BELLATRIX does not trust the answer. Every candidate must pass these checks before it is used or cached. The last two run on the live page:
- **Not volatile**: it is not built on a generated id, class or text.
- **Not positional and not state-based**: no `nth-child`, `[2]` or `last()`, and no `checked`, `disabled`, `value` or `is-active`.
- **Unique**: it finds exactly one element, in its own search context (for a shadow root, each host is looked up in its own root).
- **On target**: when the model named the line, the element that is found is that element.

The candidates that fail a check are rejected. If all of them fail, the reasons are sent back to the model and it is asked again. When no candidate passes, BELLATRIX reports that no element was found for the instruction (a `NotFoundException` in Selenium, an `ArgumentException` in Playwright).

**Prompt-driven indexing of Page Objects**
If you enable `shouldIndexPageObjects` in the settings, all POMs are indexed in Qdrant for RAG-based mapping. This increases accuracy and speeds up element resolution.

```json
"largeLanguageModelsSettings": {
  //...
  "shouldIndexPageObjects": true,
  "pageObjectFilesPath": "40. Prompts Support\\Pages"
}
```

To trigger indexing, call:
```csharp
WebDriverAiExtensions.IndexAllPageObjects();
```
You should re-run indexing if you change or add new PageObjects.

AssertByPrompt and ValidateByPrompt
--------
Write human-readable assertions or validations describing expected UI state, using the page’s semantic summary.

**Example Usage:**
```csharp
// Using NUnit extension:
driver.AssertByPrompt("the 'Out Of Stock' checkbox is checked");

// Using Bellatrix ValidateByPrompt (fluent style):
ValidateByPrompt("validate that view cart button is visible");
ValidateByPrompt("validate that the total is 54 euro and the vat is 9 euro and -5 coupon applied and exactly 1 item added");
```

**Output:**
```text
✅ AI Validate passed: validate that view cart button is visible
✅ AI Validate passed: validate that the total is 54 euro and the vat is 9 euro and -5 coupon applied and exactly 1 item added
```

**How it works:**
- BELLATRIX generates a prompt containing the full page summary in JSON and your natural language instruction.
- The LLM outputs "PASS" or "FAIL: [explanation]" for every validation or assertion.
- Failures are reported in your test output with reasoning.

Native Self-Healing via LLM
--------
When self-healing is enabled, BELLATRIX remembers every element it finds: the locator, the page and what the element looked like (its line of the snapshot). When a locator later fails (due to UI or DOM changes), BELLATRIX automatically:
1. Tries the locator candidates that are already saved for the element, if there are any. They are checked on the live page and **no model is called** when one of them works.
2. If none of them works, asks the LLM. It gets the old line of the element and only the lines of the current page that look most like it, not two whole snapshots. The answer is validated in the same way as in the element finding (up to 3 ranked candidates, unique, not volatile).
3. Retries the action with the first healed candidate. Your test code is **not** changed.
4. Saves the working candidates, so the next time the same element breaks it is healed from them without calling the model.
5. Logs the healing process and result.


**Trigger conditions:**  
- `enableSelfHealing` is set to `true` in `largeLanguageModelsSettings`.
- A locator throws due to element not found or changed attributes/structure.


**Typical scenarios:**
- IDs or attributes are renamed (e.g., `emailUpdated` → `email`).
- Elements are removed, moved, or have missing labels.
- Buttons/texts are changed (e.g., "Proceed to checkout" → "Checkout").


**Example test trigger:**  
See test: `FillCheckoutFormAndSubmit_SelfHealingEnabled` in `AutoHealingTests.cs`.

*![self-healing-output](../images/self-healing-output.jpeg)*

Smart AI Analysis via LLM
--------
On every failure (or optionally every run), BELLATRIX performs a comprehensive AI-driven analysis:

- **BDD-style logging**: Every test action and assertion is logged in detail.
- **Page snapshots**: Both successful and failing DOMs are stored and compared.
- **Screenshot support**: Full-page screenshots on failures.
- **Root cause classification**: The AI attempts to determine if the problem is a test bug, application bug, or environment issue.
- **Detailed recommendations**: Step-by-step actions for resolving detected issues.
- **Stack trace and visual context** are included for debugging.

**What Smart AI Analysis Provides:**
- Shows you the difference between previous passing and current failing DOM.
- Explains which element or locator failed, why, and what changed.
- Suggests both test and application fixes.

*![smart-ai-analysis-demo-website](../images/smart-ai-analysis-demo-website.jpeg)*
*![smart-ai-analysis](../images/smart-ai-analysis.jpeg)*

**Example output:**
```text
🧠 AI-Driven Root Cause Summary:
---
### 🧠 Root Cause Classification:  
**App Bug**  
The failure is due to a change in the application’s DOM structure...
---
### 🛠 Recommended Actions:  
1. **Fix Dropdown Elements in the Application UI**
2. **Resolve Payment Processing Logic**
3. **Adapt to New Application Flow**
4. **Improve Error Handling in Tests**
---
### 🧩 Reasoning and Evidence:  
- **Key Differences in DOM Snapshots:**  
- **Error Messages and UI Indicators:**  
- **Stack Trace Analysis:**  
- **No Evidence of Self-Healing Working:**  
---
### 🖼️ Screenshot Context:
  The screenshot likely shows the updated UI with missing dropdown options and the payment failure message.
```

Configuration and Settings
--------
All main AI features are controlled in **`testFrameworkSettings.Debug.json`** under the section **`largeLanguageModelsSettings`**.

**Sample settings:**
```json
"largeLanguageModelsSettings": {
  "modelSettings": [
    {
      "endpoint": "env_AZURE_OPENAI_ENDPOINT",
      "key": "env_AZURE_OPENAI_KEY",
      "deployment": "gpt-4o"
    },
    {
      "serviceId": "openai-embed",
      "endpoint": "env_AZURE_OPENAI_EMBEDDINGS_ENDPOINT",
      "key": "env_AZURE_OPENAI_EMBEDDINGS_KEY",
      "embeddingDeployment": "text-embedding-ada-002"
    }
  ],
  "qdrantMemoryDbEndpoint": "http://localhost:6333",
  "localCacheConnectionString": "env_LocalCacheConnectionString",
  "localCacheProjectName": "web_getting_started",
  "shouldIndexPageObjects": false,
  "pageObjectFilesPath": "40. Prompts Support\Pages",
  "memoryIndex": "PageObjects",
  "resetIndexEverytime": false,
  "locatorRetryAttempts": 5,
  "validationsTimeout": 15,
  "sleepInterval": 1,
  "enableSelfHealing": true,
  "enableSmartFailureAnalysis": true
}
```

**Where to set up:**  
- The configuration file is found in **Bellatrix.LLM** project’s root folder.
- If you run in Docker, set your model endpoints and keys as environmental variables.

**Initial Docker Compose for Local Qdrant and PostgreSQL cache:**
```bash
docker-compose -f docker-compose.local_cache_postgres.yml up -d
```

- You can find the compose file in the root folder of the **Bellatrix.LLM** project.
- In the cloud, deploy your own Qdrant instance and set the connection string and endpoint in your config/environment variables.
- Environmental variables required:  
  - `AZURE_OPENAI_ENDPOINT`  
  - `AZURE_OPENAI_KEY`  
  - `AZURE_OPENAI_EMBEDDINGS_ENDPOINT`  
  - `AZURE_OPENAI_EMBEDDINGS_KEY`  
  - `LocalCacheConnectionString`

**DB Caching Mechanism:**  
- Successfully resolved locators for prompts are stored locally in the cache, as the ordered candidates of the instruction.
- An entry is identified by the project (`localCacheProjectName`), the page URL and the instruction. The URL is normalized: its query string and fragment are dropped, the host is lower case and a trailing slash does not matter. The same page with another query string uses the same entry.
- The saved candidates are checked on the live page again every time they are used. When none of them works anymore, the entry is removed and the model is asked again.
- This allows re-use and "self-healing" between runs – no repeated AI calls for the same instruction if the locator didn’t change.
- The cache is resettable per project via `localCacheProjectName`.
- The self-healing data is saved per project, page and locator.

**Old cache tables:**  
The format of the cache tables `LocatorCache` and `SelfHealingLocators` is different from the one of the earlier BELLATRIX versions. BELLATRIX does not change or drop your tables. When it finds tables in the old format, it logs an error when the cache database is opened in the test run, and it stops using the database: nothing is read from it or written to it, and the locator caching and the self-healing are disabled. To fix it, drop the tables `LocatorCache`, `SelfHealingLocators` and `SmartTestExecutions` (or the whole database) once. The next run creates them again.

Troubleshooting & Examples
--------
- When an element is found by prompt, you will see log entries such as:
  - `⚠️ RAG-located element not present. Trying cached selectors...`
  - `🧠 Caching 2 new selector(s) for 'find 'Saturn V' quantity number input', first: css [data-testid='quantity']`
  - `✅ Using cached selector css [data-testid='quantity'].`
- If a test heals itself, you will see log entries such as:
  - `⚠️ Element not found with locator: ... Attempting self-heal...`
  - `🧠 Healed ... from the saved locator candidates.`
  - `🧠 Using AI-suggested fallback locator. Original not updated.`
- A candidate that is rejected is logged with the reason, for example `matched 2 elements, not one` or `built on a generated id, class or text`.

- If healing fails, smart AI analysis explains exactly why, and what to do next.
- You can use the provided standard output and AI analysis blocks as templates for what to expect.

Shadow DOM Support
--------
BELLATRIX supports Shadow DOM automation, including:
- Locating elements in nested shadow roots by prompt, or by CSS with a **ShadowRoot** component for each nesting level. XPath is not supported inside a shadow root.
- Healing of elements inside Shadow DOM.
- The prompt-driven locator logic works inside and outside shadow trees.

**How it works:**  
- The elements of the open shadow roots are included in the page snapshot. The line of such an element shows its shadow hosts, for example `[S:app-shell>settings-panel]`.
- For an element in a shadow root the model proposes CSS candidates only. A candidate lists the selectors of the shadow hosts, outermost first, and its CSS selector is relative to the innermost shadow root. An XPath candidate is rejected there.
- You can use `FindElementByPrompt` to locate any element, even in deeply nested Shadow DOM scenarios.

Refer to [shadow-dom.md](/web-automation/shadow-dom/) for deep technical details.