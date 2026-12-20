---
layout: default
title:  "Shadow DOM Automation"
excerpt: "Learn about automating Shadow DOM with BELLATRIX."
date:   2024-04-15 15:00:00 +0200
parent: web-automation
permalink: /web-automation/shadow-dom/
anchors:
  overview: Overview
  points-of-concern: Points of Concern
  bellatrix-solution: BELLATRIX Solution
  supported-locators: Supported Locators
  playwright: Playwright
  how-it-works: How It Works
---
Overview
--------
Shadow DOM has always been hard to test automatically. The elements are inside a shadow root and they are not accessible from outside with the normal locators of Selenium. Also, another problem with testing elements inside the Shadow DOM is that you cannot use XPath queries to search a shadow root. Inside a shadow root you locate elements with CSS.
While this isn't usually a problem as the CSS queries are quite strong themselves, they have their shortcomings — the inability to search by inner text and to traverse the DOM easily.

Another technical issue is the process, when using Selenium:

```csharp
IWebElement element = driver.FindElement(By.Id("myShadowHost"));
ISearchContext shadowRoot = element.GetShadowRoot();
shadowRoot.FindElement(By.CssSelector("#simpleInput"));
```

One has to switch the search context. While this also isn't usually a problem, it becomes one when we have nested shadow roots. This may happen due to the concern for encapsulation and reusability during the website development. While automating, what if the element we want to get for our Selenium test is in the innermost nested shadow root?

While the example is for Selenium, similar problems may be encountered with Playwright as well. Although with Playwright one can pierce nested shadow roots without switching the context, one can still use only CSS.

Points of Concern
--------
- CSS Only Queries (No XPath)
- Nested Shadow Roots

BELLATRIX Solution
--------
BELLATRIX has a **ShadowRoot** component. You create it for the shadow host and then find the elements inside the shadow root with the usual `CreateBy...` methods of the component. It is built on the public Selenium `GetShadowRoot()` API, so you don't have to switch the search context yourself.

If the element is in a nested shadow root, create one **ShadowRoot** component for each nesting level: the outer one from the page, and each inner one from the shadow root that contains its host.

```csharp
[TestMethod]
public void FindingElementInNestedShadowRoot_WithCss()
{
    var shadowRoot = App.Components.CreateById<ShadowRoot>("complexShadowHost");
    var firstActionsRoot = shadowRoot.CreateByCss<ShadowRoot>("tbody tr:first-child td:last-child > div");

    var firstEditAnchor = firstActionsRoot.CreateByCss<Anchor>("[href='#edit']");
    Assert.AreEqual("edit", firstEditAnchor.InnerText);
}
```

The same works for deeper nesting. Each level is one more **ShadowRoot**:

```csharp
var outer = App.Components.CreateById<ShadowRoot>("outerHost");
var middle = outer.CreateByCss<ShadowRoot>("#middleHost");
var inner = middle.CreateByCss<ShadowRoot>("#innerHost");

var deepButton = inner.CreateByCss<Button>("#deepButton");
```

While, using native Selenium, the first test would have been this complex:

```csharp
[TestMethod]
public void FindingElementInNestedShadowRoot() {
    IWebElement shadowHost = driver.FindElement(By.CssSelector("#complexShadowHost"));
    ISearchContext shadowRoot = shadowHost.GetShadowRoot();

    IWebElement innerShadowHost = shadowRoot.FindElement(By.CssSelector("tbody tr:first-child td:last-child > div"));
    ISearchContext nestedShadowRoot = innerShadowHost.GetShadowRoot();

    IWebElement editAnchor = nestedShadowRoot.FindElement(By.CssSelector("[href='#edit']"));

    Assert.AreEqual("edit", editAnchor.Text);
}
```

There are a few breaking points in this native Selenium test:
- What if the location of the nested shadow host changes?
- What if another nested shadow root is introduced?

With BELLATRIX you change only the locator of the affected **ShadowRoot** or add one more **ShadowRoot** for the new level.

Supported Locators
--------
A **ShadowRoot** searches its shadow root with CSS. Use `CreateByCss` and `CreateAllByCss`. The locators that are built on CSS or on the id, class or link text of the element work too. If you need to find an element by its role or accessible name, use a CSS attribute selector, for example `[role='button'][aria-label='Save']`. BELLATRIX has no separate role locator for C#.

| Locator | In a ShadowRoot (BELLATRIX Selenium) |
| --- | --- |
| `CreateByCss`, `CreateAllByCss` | Supported |
| `CreateById`, `CreateByClass`, `CreateByLinkText` | Supported |
| `CreateByXpath`, `CreateAllByXpath` | Throws `NotSupportedException` |
| `CreateByTag`, `CreateAllByTag` | Throws `NotSupportedException` |
| Locators that are built on XPath, such as `CreateByInnerTextContaining` and `CreateByLinkTextContaining` | Throws `NotSupportedException` |

The exception is thrown when you call the `CreateBy...` method on the **ShadowRoot**. The message tells you to use CSS. For XPath it is:

```text
XPath is not supported inside a shadow root. Use CSS (one ShadowRoot per nesting level).
```

```csharp
var shadowRoot = App.Components.CreateById<ShadowRoot>("basicShadowHost");

// throws NotSupportedException
var select = shadowRoot.CreateByXpath<Select>(".//select[@name='select']");

// use CSS instead
var select = shadowRoot.CreateByCss<Select>("[name='select']");
```

XPath is only a problem for the **ShadowRoot** itself. When you already have a component that is inside the shadow root, you can search from it with XPath. This is how you go back up in the DOM, which CSS cannot do:

```csharp
var shadowRoot = App.Components.CreateById<ShadowRoot>("complexShadowHost");

var table = shadowRoot.CreateByCss<Grid>("[id='shadowTable']");
var firstHeader = table.CreateByXpath<Span>(".//thead//th[1]/span");
```

Playwright
--------
With BELLATRIX Playwright the **ShadowRoot** works the same way, with the difference that CSS pierces the shadow roots. You can find an element in a nested shadow root directly from the outer **ShadowRoot**:

```csharp
var shadowRoot = App.Components.CreateById<ShadowRoot>("complexShadowHost");

var firstEditAnchor = shadowRoot.CreateByCss<Anchor>("[href='#edit']");
Assert.AreEqual("edit", firstEditAnchor.InnerText);
```

Creating one **ShadowRoot** for each nesting level is fine too. The XPath locator and the locators that are built on XPath (`CreateByInnerTextContaining`, `CreateByLinkText`, `CreateByLinkTextContaining`) throw `NotSupportedException` on a **ShadowRoot** in Playwright as well, and so do their `CreateAll...` versions. As in Selenium, you can use XPath from a component that is already inside the shadow root.

How It Works
--------
- The **ShadowRoot** component wraps the shadow host element. When you search from it, the search goes to the shadow root of the host, which is returned by the public Selenium `GetShadowRoot()` method. BELLATRIX does not parse the HTML of the shadow root and does not build absolute CSS locators.
- Before the search, the locator is checked. A locator that cannot search a shadow root throws `NotSupportedException` with a pointer to CSS, as described above.
- Every nesting level is its own **ShadowRoot**, so a change in the location of one shadow host affects only the locator of that host.
- The `InnerHtml` property of a **ShadowRoot** returns the inner HTML of its shadow root.
- A closed shadow root is searched through the driver, so you create the **ShadowRoot** in the same way (BELLATRIX Selenium).

The only prerequisite is to find the shadow host and create a **ShadowRoot** component from which searching will be done.

You can also find elements inside a shadow root by prompt. In that case BELLATRIX uses CSS locators. Read more in [AI features](/web-automation/ai-features/).
