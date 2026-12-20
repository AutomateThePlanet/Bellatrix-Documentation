---
layout: default
title:  "Use with AI Agents"
excerpt: "Ask your AI coding agent for BELLATRIX C# tests for web, desktop and mobile apps. Set it up once with the BELLATRIX Agent CLI."
date:   2026-10-27 06:50:17 +0200
permalink: /use-with-ai-agents/
anchors:
  overview: Overview
  install-the-cli: Install the CLI
  set-up-your-agent: Set Up Your Agent
  ask-your-agent: Ask Your Agent
  learn-more: Learn More
---
Overview
--------
With the **BELLATRIX Agent**, you describe a test in plain language and your AI coding agent (Claude Code, GitHub Copilot, Cursor or another agent) writes the BELLATRIX C# test, runs each step in the live app and resolves stable locators. You talk to the agent; the agent uses the `bellatrix` CLI, so you never need to call it yourself.

The full guide is at [bellatrix.solutions/agent](https://bellatrix.solutions/agent/). This page is the short version for C#.

Install the CLI
---------------
Once per machine. You need the .NET SDK 10 or later. The CLI is the [Bellatrix.Cli](https://www.nuget.org/packages/Bellatrix.Cli) package on NuGet:
```bash
dotnet tool install -g Bellatrix.Cli
bellatrix --version
```
The last command prints the version, for example `{"version":"3.3.0"}`. Details, drivers and updates: [Install and update](https://bellatrix.solutions/agent/install/).

Set Up Your Agent
-----------------
In the root of your test repository, run:
```bash
bellatrix init --agent claude --language csharp --domains desktop,web,mobile
```
Replace `claude` with your agent and keep only the app types you test. For API tests add `api` to `--domains`. `init` writes the BELLATRIX skills and helper agents into your repository, in your agent's own layout. Supported agents and app types: [Support matrix](https://bellatrix.solutions/agent/support-matrix/). All options: [Set up your agent](https://bellatrix.solutions/agent/init/).

Your test project references BELLATRIX as usual (see [How to Use Starter Kits?](../general-information/how-to-use-starter-kits/)).

Ask Your Agent
--------------
Then ask your agent, for example:
```prompt
Write a BELLATRIX test for TC-1006 Convert 1 meter to feet in the Windows Calculator.
```
```prompt
Automate TC-1006.
```
```prompt
Run TC-1006 in Calculator first and show me the locators you found.
```

See [Automate a test case](https://bellatrix.solutions/agent/automate-test-case/) for how to write the test case and what the agent does with it.

Learn More
----------
- [BELLATRIX Agent documentation](https://bellatrix.solutions/agent/): workflow, web, desktop and mobile guides, CLI reference, known limits.
- [Release notes](https://bellatrix.solutions/roadmap/) and the [Agent changelog](https://bellatrix.solutions/agent/changelog/).
- The CLI and the skill templates are open source: [BELLATRIX-Agent on GitHub](https://github.com/AutomateThePlanet/BELLATRIX-Agent).
