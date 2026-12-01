(() => {
  "use strict";

  const STORAGE_KEY = "anchor-finance-prototype-v1";
  const INITIAL_STATE = {
    goals: [
      { id: "goal-house", name: "Build a House", target: 20000, saved: 8450, contribution: 500 },
      { id: "goal-portugal", name: "Summer in Portugal", target: 3000, saved: 1240, contribution: 146.67 }
    ],
    activeGoalId: "goal-house",
    budget: { total: 3300, needsSpent: 1240, wantsSpent: 820, savingsSpent: 1060, needsLimit: 1700, wantsLimit: 1000, savingsLimit: 1240 },
    netWorth: 24680.5,
    accounts: [
      { bank: "Chase", kind: "Total Checking", balance: 4120.5 },
      { bank: "Ally", kind: "Online Savings", balance: 20560 }
    ],
    transactions: [
      { description: "Monthly rent", category: "Needs", amount: 1054, type: "expense", date: "2026-05-17" },
      { description: "Grocery market", category: "Needs", amount: 186, type: "expense", date: "2026-05-16" },
      { description: "Dinner with friends", category: "Wants", amount: 96.5, type: "expense", date: "2026-05-15" },
      { description: "Neighborhood coffee", category: "Wants", amount: 72, type: "expense", date: "2026-05-14" },
      { description: "Weekend farmers market", category: "Wants", amount: 651.5, type: "expense", date: "2026-05-12" },
      { description: "Payday", category: "Income", amount: 4800, type: "income", date: "2026-05-10" }
    ],
    monthlyIncome: 4800
  };

  function loadState() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) return structuredClone(INITIAL_STATE);
      const parsed = JSON.parse(saved);
      if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.transactions) || !Array.isArray(parsed.accounts)) {
        throw new Error("Saved Anchor Finance data has an unexpected format.");
      }
      if (!Array.isArray(parsed.goals)) {
        parsed.goals = parsed.goal
          ? [{ id: "goal-house", ...parsed.goal }]
          : structuredClone(INITIAL_STATE.goals);
      }
      parsed.goals = parsed.goals.map((goal, index) => ({
        id: goal.id || `goal-${index + 1}`,
        name: String(goal.name || "My goal"),
        target: Number(goal.target) || 0,
        saved: Number(goal.saved) || 0,
        contribution: Number(goal.contribution) || 0
      }));
      if (!parsed.goals.length) parsed.goals = structuredClone(INITIAL_STATE.goals);
      parsed.activeGoalId = parsed.goals.some(goal => goal.id === parsed.activeGoalId)
        ? parsed.activeGoalId
        : parsed.goals[0].id;
      return parsed;
    } catch (error) {
      console.error("Could not load saved Anchor Finance data.", error);
      return structuredClone(INITIAL_STATE);
    }
  }

  const state = loadState();

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
      console.error("Could not save Anchor Finance data.", error);
      announceError("Your browser couldn't save this change. Check available storage and try again.");
    }
  }

  function announceError(message) {
    const status = document.querySelector("#transaction-status, #goal-form-status, #bank-status");
    if (status) status.textContent = message;
  }

  function money(amount, decimals = 0) {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    }).format(Number(amount) || 0);
  }

  function safePercent(value, max) {
    if (!max || max <= 0) return 0;
    return Math.max(0, Math.min(100, (value / max) * 100));
  }

  function isValidMoney(amount, allowZero = false) {
    return Number.isFinite(amount) && amount >= (allowZero ? 0 : 0.01);
  }

  function recommendedMonthlySavings(target, saved) {
    const remaining = Math.max(0, target - saved);
    return remaining === 0 ? 0 : Math.ceil((remaining / 12) * 100) / 100;
  }

  function setText(selector, text) {
    const element = document.querySelector(selector);
    if (element) element.textContent = text;
  }

  function setWidth(selector, percent) {
    const element = document.querySelector(selector);
    if (element) element.style.width = `${percent}%`;
  }

  function estimatedDate(goal) {
    const remaining = Math.max(0, goal.target - goal.saved);
    if (remaining === 0) return "Goal reached!";
    if (goal.contribution <= 0) return "Add a monthly amount";
    const date = new Date();
    date.setDate(1);
    date.setMonth(date.getMonth() + Math.ceil(remaining / goal.contribution));
    return `Est. ${new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric" }).format(date)}`;
  }

  function getActiveGoal() {
    return state.goals.find(goal => goal.id === state.activeGoalId) || state.goals[0];
  }

  function progressGoal() {
    const goal = getActiveGoal();
    if (!goal) return;
    const percent = safePercent(goal.saved, goal.target);
    const gap = Math.max(0, goal.target - goal.saved);
    const weekly = goal.contribution * 12 / 52;
    const completeLabel = `${Math.round(percent)}% complete`;

    setText("#goal-name", goal.name);
    setText("#goal-saved", money(goal.saved));
    setText("#goal-target", money(goal.target));
    setText("#goal-percent", completeLabel);
    setText("#goal-date", estimatedDate(goal));
    setWidth("#goal-progress", percent);
    setText("#goal-pace", gap === 0 ? "You did it! Take a moment to celebrate this milestone." : `At ${money(goal.contribution)} a month, your dream is getting closer every month.`);

    setText("#projection-goal-name", goal.name);
    setText("#projection-saved", money(goal.saved));
    setText("#projection-target", money(goal.target));
    setText("#projection-percent", completeLabel);
    setText("#projection-date", estimatedDate(goal));
    setText("#projection-monthly", money(goal.contribution));
    setText("#projection-weekly", money(weekly));
    setText("#projection-gap", money(gap));
    setText("#projection-summary", gap === 0
      ? "You reached your goal. Enjoy the milestone you've worked toward."
      : `Keep setting aside ${money(goal.contribution)} each month and you'll reach your goal in about ${Math.ceil(gap / goal.contribution)} months.`);
    setWidth("#projection-progress", percent);

    const goalNameInput = document.querySelector("#goal-name-input");
    const goalTargetInput = document.querySelector("#goal-target-input");
    const goalSavedInput = document.querySelector("#goal-saved-input");
    const goalContributionInput = document.querySelector("#goal-contribution-input");
    if (goalNameInput) goalNameInput.value = goal.name;
    if (goalTargetInput) goalTargetInput.value = goal.target;
    if (goalSavedInput) goalSavedInput.value = goal.saved;
    if (goalContributionInput) goalContributionInput.value = goal.contribution;
    renderGuidance(gap, goal.contribution);
  }

  function renderGuidance(gap, contribution) {
    const container = document.querySelector("#guidance-list");
    if (!container) return;
    const monthly = money(contribution);
    const cutback = money(Math.max(25, Math.round(contribution * 0.1)));
    const steps = [
      {
        title: "Make payday your ally",
        body: `Set an automatic ${monthly} transfer for the day after payday. A consistent rhythm makes progress feel effortless.`
      },
      {
        title: "Give savings its own home",
        body: `Keep your goal money in a separate high-yield savings account or vault. Even a small yield can help your ${money(gap)} gap feel lighter.`
      },
      {
        title: "Find one easy trade-off",
        body: gap > 10000
          ? `Try trimming one discretionary category by ${cutback} each month and add that amount to your goal contribution.`
          : `A small ${cutback} monthly trim to dining out or subscriptions could bring your goal date forward.`
      }
    ];
    container.replaceChildren(...steps.map((step, index) => {
      const article = document.createElement("article");
      article.className = "guidance-step";
      const number = document.createElement("span");
      number.className = "step-number";
      number.textContent = String(index + 1);
      const title = document.createElement("h3");
      title.textContent = step.title;
      const body = document.createElement("p");
      body.textContent = step.body;
      article.append(number, title, body);
      return article;
    }));
  }

  function renderBudget() {
    const budget = state.budget;
    const expenses = budget.needsSpent + budget.wantsSpent;
    const available = Math.max(0, budget.total - expenses);
    const planSpent = expenses;
    const percent = safePercent(planSpent, budget.total);
    const needsPercent = safePercent(budget.needsSpent, budget.needsLimit);
    const wantsPercent = safePercent(budget.wantsSpent, budget.wantsLimit);
    const savingsPercent = safePercent(budget.savingsSpent, budget.savingsLimit);

    setText("#budget-left", money(available));
    setText("#budget-spent", money(planSpent));
    setText("#budget-total", money(budget.total));
    setWidth("#budget-progress", percent);
    setText("#needs-amount", money(budget.needsSpent));
    setText("#wants-amount", money(budget.wantsSpent));
    setText("#budget-amount", money(budget.total));
    setText("#activity-spent", money(planSpent));
    setText("#activity-total", money(budget.total));
    setText("#activity-income", money(state.monthlyIncome));
    setText("#activity-available", money(available));
    setText("#budget-spent-label", money(planSpent));
    setText("#budget-plan-label", money(budget.total));
    setText("#activity-needs", `${money(budget.needsSpent)} / ${money(budget.needsLimit)}`);
    setText("#activity-wants", `${money(budget.wantsSpent)} / ${money(budget.wantsLimit)}`);
    setText("#activity-savings", `${money(budget.savingsSpent)} / ${money(budget.savingsLimit)}`);
    setText("#insight-remaining", money(available));
    setWidth("#needs-progress", needsPercent);
    setWidth("#wants-progress", wantsPercent);
    setWidth("#savings-progress", savingsPercent);
  }

  function iconForTransaction(transaction) {
    if (transaction.type === "income") return "↗";
    if (transaction.category === "Needs") return "⌂";
    if (transaction.category === "Savings") return "⌁";
    return "♡";
  }

  function readableDate(dateString) {
    const date = new Date(`${dateString}T12:00:00`);
    if (Number.isNaN(date.getTime())) return dateString;
    return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(date);
  }

  function transactionRow(transaction) {
    const row = document.createElement("div");
    row.className = "transaction-row";
    const icon = document.createElement("span");
    icon.className = `transaction-icon${transaction.type === "income" ? " income" : ""}`;
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = iconForTransaction(transaction);
    const copy = document.createElement("div");
    copy.className = "transaction-copy";
    const title = document.createElement("strong");
    title.textContent = transaction.description;
    const detail = document.createElement("small");
    detail.textContent = `${transaction.category} · ${readableDate(transaction.date)}`;
    copy.append(title, detail);
    const amount = document.createElement("span");
    amount.className = `transaction-amount${transaction.type === "income" ? " positive" : ""}`;
    amount.textContent = `${transaction.type === "income" ? "+" : "−"}${money(transaction.amount, 2)}`;
    row.append(icon, copy, amount);
    return row;
  }

  function renderTransactions() {
    const sorted = [...state.transactions].sort((a, b) => b.date.localeCompare(a.date));
    const recent = document.querySelector("#recent-transactions");
    const all = document.querySelector("#all-transactions");
    if (recent) recent.replaceChildren(...sorted.slice(0, 4).map(transactionRow));
    if (all) all.replaceChildren(...sorted.map(transactionRow));
    setText("#transaction-count", `${sorted.length} transaction${sorted.length === 1 ? "" : "s"}`);
  }

  function renderAccounts() {
    const container = document.querySelector("#account-list");
    if (!container) return;
    container.replaceChildren(...state.accounts.map(account => {
      const row = document.createElement("div");
      row.className = "account-row";
      const icon = document.createElement("span");
      icon.className = "account-bank-icon";
      icon.setAttribute("aria-hidden", "true");
      icon.textContent = account.bank.slice(0, 1);
      const name = document.createElement("span");
      name.className = "account-name";
      name.append(document.createTextNode(account.bank));
      const detail = document.createElement("small");
      detail.textContent = account.kind;
      name.append(detail);
      const balance = document.createElement("strong");
      balance.className = "account-balance";
      balance.textContent = money(account.balance, 2);
      row.append(icon, name, balance);
      return row;
    }));
    setText("#net-worth", money(state.netWorth, 2));
    setText("#goal-count", `${state.goals.filter(goal => goal.saved < goal.target).length} goals`);
  }

  function render() {
    progressGoal();
    renderBudget();
    renderTransactions();
    renderAccounts();
    renderGoalsList();
  }

  function renderGoalsList() {
    const container = document.querySelector("#other-goals-list");
    if (!container) return;
    container.replaceChildren(...state.goals.map(goal => {
      const row = document.createElement("div");
      row.className = "other-goal";
      row.dataset.goalId = goal.id;

      const icon = document.createElement("div");
      icon.className = "other-goal-icon";
      icon.textContent = goal.saved >= goal.target ? "✓" : "◎";

      const copy = document.createElement("button");
      copy.type = "button";
      copy.className = "other-goal-copy";
      const copyName = document.createElement("strong");
      copyName.textContent = goal.name;
      const copyAmount = document.createElement("span");
      copyAmount.textContent = `${money(goal.saved)} of ${money(goal.target)}`;
      copy.append(copyName, copyAmount);
      copy.addEventListener("click", () => selectGoal(goal.id));

      const progress = document.createElement("div");
      progress.className = "other-goal-progress";
      const percent = safePercent(goal.saved, goal.target);
      progress.innerHTML = `<div class="progress-track"><span style="width:${percent}%"></span></div><small>${Math.round(percent)}%</small>`;

      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "goal-delete";
      remove.setAttribute("aria-label", `Delete ${goal.name}`);
      remove.textContent = "×";
      remove.addEventListener("click", () => deleteGoal(goal.id));

      row.append(icon, copy, progress, remove);
      return row;
    }));
  }

  function selectGoal(goalId) {
    state.activeGoalId = goalId;
    saveState();
    progressGoal();
    renderGoalsList();
    document.querySelector("#goal-form")?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function deleteGoal(goalId) {
    if (state.goals.length <= 1) {
      setText("#goal-form-status", "Keep at least one savings goal.");
      return;
    }
    state.goals = state.goals.filter(goal => goal.id !== goalId);
    if (state.activeGoalId === goalId) state.activeGoalId = state.goals[0].id;
    saveState();
    progressGoal();
    renderGoalsList();
  }

  function setupGoalForm() {
    const form = document.querySelector("#goal-form");
    if (!form) return;
    const targetInput = form.querySelector('[name="target"]');
    const savedInput = form.querySelector('[name="saved"]');
    const contributionInput = form.querySelector('[name="contribution"]');
    const submitButton = form.querySelector('button[type="submit"]');
    const heading = document.querySelector("#goal-editor-heading");
    const updateRecommendedContribution = () => {
      const target = Number(targetInput?.value);
      const saved = Number(savedInput?.value);
      if (!Number.isFinite(target) || target < 0.01 || !Number.isFinite(saved) || saved < 0) return;
      if (contributionInput) contributionInput.value = recommendedMonthlySavings(target, saved).toFixed(2);
    };
    targetInput?.addEventListener("input", updateRecommendedContribution);
    savedInput?.addEventListener("input", updateRecommendedContribution);
    form.addEventListener("submit", event => {
      event.preventDefault();
      const data = new FormData(form);
      const name = String(data.get("name") || "").trim();
      const target = Number(data.get("target"));
      const saved = Number(data.get("saved"));
      const contribution = Number(data.get("contribution"));
      if (!name || !isValidMoney(target) || !isValidMoney(saved, true) ||
          !isValidMoney(contribution, true) || saved > target) {
        setText("#goal-form-status", "Enter a name and valid positive amounts. Saved must be no more than your target.");
        return;
      }
      const activeGoal = getActiveGoal();
      if (form.dataset.mode === "create") {
        const id = `goal-${Date.now()}`;
        state.goals.push({ id, name, target, saved, contribution });
        state.activeGoalId = id;
      } else if (activeGoal) {
        Object.assign(activeGoal, { name, target, saved, contribution });
      }
      saveState();
      progressGoal();
      renderGoalsList();
      form.dataset.mode = "edit";
      if (submitButton) submitButton.textContent = "Update my plan";
      if (heading) heading.textContent = "Update goal";
      setText("#goal-form-status", "Your savings plan is up to date.");
    });

    document.querySelector("#create-goal-button")?.addEventListener("click", () => {
      form.dataset.mode = "create";
      form.querySelector('[name="name"]').value = "";
      targetInput.value = "";
      savedInput.value = "0";
      contributionInput.value = "";
      if (submitButton) submitButton.textContent = "Create goal";
      if (heading) heading.textContent = "Create a goal";
      setText("#goal-form-status", "");
      form.scrollIntoView({ behavior: "smooth", block: "center" });
      form.querySelector('[name="name"]')?.focus();
    });
    form.dataset.mode = "edit";
  }

  function setupTransactionForm() {
    const form = document.querySelector("#transaction-form");
    if (!form) return;
    const date = form.querySelector('[name="date"]');
    const categorySelect = form.querySelector('[name="category"]');
    const customCategoryField = form.querySelector("#custom-category-field");
    const customCategoryInput = form.querySelector('[name="customCategory"]');
    const updateCustomCategoryVisibility = () => {
      const isCustom = categorySelect?.value === "Custom";
      if (customCategoryField) customCategoryField.hidden = !isCustom;
      if (customCategoryInput) customCategoryInput.required = isCustom;
    };
    categorySelect?.addEventListener("change", updateCustomCategoryVisibility);
    updateCustomCategoryVisibility();
    if (date && !date.value) date.value = new Date().toISOString().slice(0, 10);
    const typeInputs = form.querySelectorAll('[name="type"]');
    typeInputs.forEach(input => input.addEventListener("change", () => {
      const category = form.querySelector('[name="category"]');
      if (input.checked && input.value === "income") category.value = "Income";
      else if (input.checked && category.value === "Income") category.value = "Wants";
      updateCustomCategoryVisibility();
    }));
    form.addEventListener("submit", event => {
      event.preventDefault();
      const data = new FormData(form);
      const description = String(data.get("description") || "").trim();
      const amount = Number(data.get("amount"));
      const type = String(data.get("type"));
      const selectedCategory = String(data.get("category"));
      const customCategory = String(data.get("customCategory") || "").trim();
      const category = type === "income"
        ? "Income"
        : selectedCategory === "Custom"
          ? customCategory
          : selectedCategory;
      const transactionDate = String(data.get("date"));
      if (!description || !isValidMoney(amount) || (type === "expense" && selectedCategory === "Custom" && !customCategory) || !/^\d{4}-\d{2}-\d{2}$/.test(transactionDate)) {
        setText("#transaction-status", "Add a description, valid amount, date, and custom category name if needed.");
        return;
      }
      state.transactions.unshift({ description, amount, type, category, date: transactionDate });
      if (type === "income") {
        state.netWorth += amount;
        state.monthlyIncome += amount;
      } else if (category === "Savings") {
        state.budget.savingsSpent += amount;
        const activeGoal = getActiveGoal();
        if (activeGoal) activeGoal.saved = Math.min(activeGoal.target, activeGoal.saved + amount);
      } else {
        const key = category === "Needs" ? "needsSpent" : "wantsSpent";
        state.budget[key] += amount;
        state.netWorth -= amount;
      }
      saveState();
      render();
      form.reset();
      updateCustomCategoryVisibility();
      if (date) date.value = new Date().toISOString().slice(0, 10);
      setText("#transaction-status", "Transaction saved. Your dashboard is up to date.");
    });
  }

  function setupBankModal() {
    const modal = document.querySelector("#bank-modal");
    if (!modal) return;
    document.querySelectorAll("[data-open-bank]").forEach(button => button.addEventListener("click", () => {
      setText("#bank-status", "");
      const search = document.querySelector("#bank-search");
      if (search) search.value = "";
      modal.showModal();
      search?.focus();
    }));
    modal.querySelectorAll("[data-close-modal]").forEach(button => button.addEventListener("click", () => modal.close()));
    modal.addEventListener("click", event => {
      if (event.target === modal) modal.close();
    });
    const search = document.querySelector("#bank-search");
    if (search) search.addEventListener("input", () => {
      const query = search.value.trim().toLowerCase();
      modal.querySelectorAll(".bank-option").forEach(option => {
        option.hidden = !option.dataset.bank.toLowerCase().includes(query);
      });
    });
    modal.querySelectorAll(".bank-option").forEach((option, index) => option.addEventListener("click", () => {
      const bank = option.dataset.bank;
      if (state.accounts.some(account => account.bank === bank)) {
        setText("#bank-status", `${bank} is already connected.`);
        return;
      }
      const sampleAccounts = [
        { kind: "Everyday Checking", balance: 3284.72 },
        { kind: "High-Yield Savings", balance: 11850.36 },
        { kind: "Cash Rewards Checking", balance: 2760.18 },
        { kind: "Performance Savings", balance: 9365.44 }
      ];
      const account = sampleAccounts[index % sampleAccounts.length];
      state.accounts.push({ bank, ...account });
      state.netWorth += account.balance;
      saveState();
      renderAccounts();
      setText("#bank-status", `${bank} ${account.kind} connected successfully.`);
    }));
  }

  function setupActivityShortcut() {
    const button = document.querySelector("#open-transaction-form");
    const formPanel = document.querySelector("#transaction-panel");
    if (button && formPanel) button.addEventListener("click", () => {
      formPanel.scrollIntoView({ behavior: "smooth", block: "center" });
      const firstField = formPanel.querySelector("#transaction-description");
      window.setTimeout(() => firstField?.focus(), 250);
    });
  }

  render();
  setupGoalForm();
  setupTransactionForm();
  setupBankModal();
  setupActivityShortcut();
})();
