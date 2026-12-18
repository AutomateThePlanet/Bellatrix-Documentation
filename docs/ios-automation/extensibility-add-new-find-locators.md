---
layout: default
title:  "Extensibility- Add New Find Locators"
excerpt: "Learn how to extend BELLATRIX adding new custom find locators."
date:   2021-11-23 06:50:17 +0200
parent: ios-automation
permalink: /ios-automation/extensibility-add-new-find-locators/
anchors:
  introduction: Introduction
  example: Example
  usage: Usage
---
Introduction
------------
Imagine that you want to create a new locator for finding all elements with name starting with specific value. First, you need to create a new 'FindStrategy' class.

Example
-------
```csharp
public class NameStartingWithFindStrategy : FindStrategy<IOSDriver, AppiumElement>
{
    private readonly string _locatorValue;

    public NameStartingWithFindStrategy(string name)
        : base(name)
    {
        _locatorValue = $"//*[starts-with(@name, '{Value}')]";
    }

    public override AppiumElement FindElement(IOSDriver searchContext)
    {
        return searchContext.FindElement(MobileBy.XPath(_locatorValue));
    }

    public override IEnumerable<AppiumElement> FindAllElements(IOSDriver searchContext)
    {
        return searchContext.FindElements(MobileBy.XPath(_locatorValue));
    }

    public override AppiumElement FindElement(AppiumElement element)
    {
        return element.FindElement(MobileBy.XPath(_locatorValue));
    }

    public override IEnumerable<AppiumElement> FindAllElements(AppiumElement element)
    {
        return element.FindElements(MobileBy.XPath(_locatorValue));
    }

    public override string ToString()
    {
        return $"Name starting with = {Value}";
    }
}
```
We override all available methods and use XPath expression for finding an element with name starting with.

To ease the usage of the locator, we need to create an extension methods for ComponentCreateService and Component classes.

```csharp
public static class ComponentRepositoryExtensions
{
    public static TComponent CreateByNameStartingWith<TComponent>(this ComponentCreateService repo, string id)
        where TComponent : Component<IOSDriver, AppiumElement> => repo.Create<TComponent, NameStartingWithFindStrategy, IOSDriver, AppiumElement>(new NameStartingWithFindStrategy(id));

    public static ComponentsList<TComponent, NameStartingWithFindStrategy, IOSDriver, AppiumElement> CreateAllByNameStartingWith<TComponent>(this ComponentCreateService repo, string id)
        where TComponent : Component<IOSDriver, AppiumElement> => new ComponentsList<TComponent, NameStartingWithFindStrategy, IOSDriver, AppiumElement>(new NameStartingWithFindStrategy(id), null);
}
```

```csharp
public static class ComponentCreateExtensions
{
    public static TComponent CreateByNameStartingWith<TComponent>(this Component<IOSDriver, AppiumElement> element, string id)
        where TComponent : Component<IOSDriver, AppiumElement> => element.Create<TComponent, NameStartingWithFindStrategy>(new NameStartingWithFindStrategy(id));

    public static ComponentsList<TComponent, NameStartingWithFindStrategy, IOSDriver, AppiumElement> CreateAllByNameStartingWith<TComponent>(this Component<IOSDriver, AppiumElement> element, string id)
        where TComponent : Component<IOSDriver, AppiumElement> => new ComponentsList<TComponent, NameStartingWithFindStrategy, IOSDriver, AppiumElement>(new NameStartingWithFindStrategy(id), element.WrappedElement);
}
```

Usage
------------
```csharp
using Bellatrix.Mobile.IOS.GettingStarted.ExtensionMethodsLocators;
using Microsoft.VisualStudio.TestTools.UnitTesting;

namespace Bellatrix.Mobile.IOS.GettingStarted
{
    [TestFixture]
    public class AddNewFindLocatorsTests : IOSTest
    {
        [Test]
        public void ButtonClicked_When_CallClickMethod()
        {
            var button = App.Components.CreateByNameStartingWith<Button>("Compute");

            button.Click();
        }
    }
}
```
You need to add a using statement to the namespace where the extension methods for new locator are situated.

```csharp
using Bellatrix.Mobile.IOS.GettingStarted.ExtensionMethodsLocators;
```
After that, you can use the new locator as it was originally part of BELLATRIX.
```csharp
var button = App.Components.CreateByNameStartingWith<Button>("Compute");
```