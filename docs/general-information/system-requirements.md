---
layout: default
title:  "System Requirements"
excerpt: "What do you need to install and run all BELLATRIX libraries and tools?"
date:   2021-02-20 06:50:17 +0200
parent: general-information
permalink: /general-information/system-requirements/
anchors:
  overview: Overview
  space-requirements: Space Requirements
  supported-code-editors: Supported Code Editors
  sdks-and-frameworks-prerequisites: SDKs and Frameworks Prerequisites
---
Overview
--------
BELLATRIX is not a single thing, it contains multiple framework libraries, extensions and tools. The tool is built to be cross-platform, however some of the features can only be used under Windows since they are written for Visual Studio.

Space Requirements
------------------
You need **~240 MB of free space** (full installation on Windows)

**Note**: The space may vary based on which OS you install BELLATRIX. Additionaly, templates for each installed version of Visual Studio are installed which may increase the space requirements.

Supported Code Editors
----------------------
The recommended code editor for writing BELLATRIX tests is Visual Studio 2019 or higher (preferably on Windows).

NOTE: After the release of .NET Framework 5.0, Microsoft officially stopped support of .NET Core development in older versions of Visual Studio.

### Other Supported Editors: ###
- Visual Studio Code
- Visual Studio for Mac
- Rider: Cross-platform .NET IDE

SDKs and Frameworks Prerequisites
-------------------------------- 
[**.NET Core SDK 5**](https://www.microsoft.com/net/download/windows) or higher (usually comes with Visual Studio installation or updates)

For BELLATRIX desktop modules (on Windows) you need [**Node.js**](https://nodejs.org/en/download) and [**Appium**](https://appium.io/) 3.0.0 or higher (`npm install -g appium@latest`). BELLATRIX Desktop works with Appium and its **NovaWindows** driver, so set `"automationName": "NovaWindows"` in the `executionSettings` of the desktop configuration (the default value of the setting is `WinAppDriver`).

By default (`"shouldStartLocalService": "true"`) you do not start Appium yourself. Call `App.StartAppiumServer()` in the `TestsInitialize` class of your desktop tests. It checks the Appium version, installs or updates the NovaWindows driver, and starts the Appium server on the host and port from the `url` of `executionSettings`. Set `shouldStartLocalService` to `false` if you start Appium yourself before running the tests.

For BELLATRIX mobile modules you need to download and install [**Appium**](http://appium.io/). You need to make sure it is started before running any BELLATRIX mobile tests.