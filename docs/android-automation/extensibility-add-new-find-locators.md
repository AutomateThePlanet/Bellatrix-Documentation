---
layout: default
title:  "Extensibility- Add New Find Locators"
excerpt: "Learn how to extend BELLATRIX adding new custom find locators."
date:   2021-10-23 06:50:17 +0200
parent: android-automation
permalink: /android-automation/extensibility-add-new-find-locators/
anchors:
  introduction: Introduction
  example: Example
  usage: Usage
---
Introduction
------------
Imagine that you want to create a new locator for finding all elements with ID starting with specific value. First, you need to create a new 'FindStrategy' class.

Example
-------
```csharp
public class FindIdStartingWithStrategy : FindStrategy<AndroidDriver, AppiumElement>
{
    private readonly string _locatorValue;

    public FindIdStartingWithStrategy(string name)
        : base(name)
    {
        _locatorValue = $"new UiSelector().resourceIdMatches(\"{Value}.*\");";
    }

    public override AppiumElement FindElement(AndroidDriver searchContext)
    {
        return searchContext.FindElement(MobileBy.AndroidUIAutomator(_locatorValue));
    }

    public override IEnumerable<AppiumElement> FindAllElements(AndroidDriver searchContext)
    {
        return searchContext.FindElements(MobileBy.AndroidUIAutomator(_locatorValue));
    }

    public override AppiumElement FindElement(AppiumElement element)
    {
        return element.FindElement(MobileBy.AndroidUIAutomator(_locatorValue));
    }

    public override IEnumerable<AppiumElement> FindAllElements(AppiumElement element)
    {
        return element.FindElements(MobileBy.AndroidUIAutomator(_locatorValue));
    }

    public override string ToString()
    {
        return $"ID starting with = {Value}";
    }
}
```
We override all available methods and use UIAutomator regular expression for finding an element with ID starting with.

To ease the usage of the locator, we need to create an extension methods for ComponentCreateService and Component classes.

```csharp
public static class ComponentRepositoryExtensions
{
    public static TComponent CreateByIdStartingWith<TComponent>(this ComponentCreateService repo, string id)
        where TComponent : Component<AndroidDriver, AppiumElement> => repo.Create<TComponent, FindIdStartingWithStrategy, AndroidDriver, AppiumElement>(new FindIdStartingWithStrategy(id));

    public static ComponentsList<TComponent, FindIdStartingWithStrategy, AndroidDriver, AppiumElement> CreateAllByIdStartingWith<TComponent>(this ComponentCreateService repo, string id)
        where TComponent : Component<AndroidDriver, AppiumElement> => new ComponentsList<TComponent, FindIdStartingWithStrategy, AndroidDriver, AppiumElement>(new FindIdStartingWithStrategy(id), null);
}
```

```csharp
public static class ComponentCreateExtensions
{
    public static TComponent CreateByIdStartingWith<TComponent>(this Component<AndroidDriver, AppiumElement> element, string id)
        where TComponent : Component<AndroidDriver, AppiumElement> => element.Create<TComponent, FindIdStartingWithStrategy>(new FindIdStartingWithStrategy(id));

    public static ComponentsList<TComponent, FindIdStartingWithStrategy, AndroidDriver, AppiumElement> CreateAllByIdStartingWith<TComponent>(this Component<AndroidDriver, AppiumElement> element, string id)
        where TComponent : Component<AndroidDriver, AppiumElement> => new ComponentsList<TComponent, FindIdStartingWithStrategy, AndroidDriver, AppiumElement>(new FindIdStartingWithStrategy(id), element.WrappedElement);
}
```

Usage
------------
```csharp
using Bellatrix.Mobile.Android.GettingStarted.ExtensionMethodsLocators;
using Microsoft.VisualStudio.TestTools.UnitTesting;

namespace Bellatrix.Mobile.Android.GettingStarted
{
    [TestFixture]
    [Android(Constants.AndroidNativeAppPath,
        Constants.AndroidDefaultAndroidVersion,
        Constants.AndroidDefaultDeviceName,
        Constants.AndroidNativeAppAppExamplePackage,
        ".view.Controls1",
        Lifecycle.ReuseIfStarted)]
    public class AddNewFindLocatorsTests : AndroidTest
    {
        [Test]
        public void ButtonClicked_When_CallClickMethod()
        {
            var button = App.Components.CreateByIdStartingWith<Button>("button");

            button.Click();
        }
    }
}
```
You need to add a using statement to the namespace where the extension methods for new locator are situated.

```csharp
using Bellatrix.Mobile.Android.GettingStarted.ExtensionMethodsLocators;
```
After that, you can use the new locator as it was originally part of BELLATRIX.
```csharp
var button = App.Components.CreateByIdStartingWith<Button>("button");
```