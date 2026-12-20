---
layout: default
title:  "Static Analysis"
excerpt: "Learn how to use the BELLATRIX Static Analysis."
date:   2021-10-23 06:50:17 +0200
parent: android-automation
permalink: /android-automation/static-analysis/
anchors:
  introduction: Introduction
  benefits: Benefits
  bellatrix-coding-standards-modules: BELLATRIX Coding Standards Modules
---
Introduction
------------
Coding standards define a programming style. A coding standard does not usually concern itself with wrong or right in a more abstract sense. It is merely a set of rules and guidelines for the formatting of source code.

Benefits
--------
- Seamless Code Integration
- Team Member Integration
- Easy to Debug and Maintain
- Readability
- Minimizes Communication
- Minimizes Performance Pitfalls
- Saves Money Due to Less Man Hours

BELLATRIX Coding Standards Modules
----------------------------------

The BELLATRIX repository contains files for two tools that help you apply coding standards in your tests.

### .editorconfig  ###

**EditorConfig** helps developers define and maintain consistent coding styles between different editors and IDEs. The **EditorConfig** project consists of a file format for defining coding styles and a collection of text editor plugins that enable editors to read the file format and adhere to defined styles. 
**EditorConfig** files are easily readable, and they work nicely with version control systems.
You can override the global Visual Studio settings through a **.editorconfig** file placed on solution level.
The BELLATRIX project templates do not contain a **.editorconfig** file. The BELLATRIX repository has one at its root and one in its **shared** folder; you can use them as examples and change the rules to follow your company's global coding standards.

You can read more about it [here](https://www.automatetheplanet.com/coding-styles-editorconfig/).

### StyleCop ###

**StyleCop** is an open source static code analysis tool that checks C# code for conformance to recommended coding styles. The [StyleCopAnalyzers](https://github.com/DotNetAnalyzers/StyleCopAnalyzers) project brings its rules to the build as the **StyleCop.Analyzers** NuGet package.

The BELLATRIX project templates do not install **StyleCop.Analyzers** and do not reference a StyleCop ruleset, so no StyleCop rules are applied to them by default. The BELLATRIX repository only keeps a **stylecop.json** and a **StyleCopeRules.ruleset** file in its **shared** folder. If you want StyleCop in your tests, add the **StyleCop.Analyzers** package to your test project and reference these two files in its project file.