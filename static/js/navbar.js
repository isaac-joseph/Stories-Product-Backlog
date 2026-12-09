(() => {
    const header = document.querySelector(".header");
    const logo = header?.querySelector(".logo");

    if (!logo) return;

    const projectId = new URLSearchParams(
        window.location.search
    ).get("project");

    const currentPage = window.location.pathname
        .replace(/\/index\.html$/, "")
        .replace(/\/$/, "");

    const nav = document.createElement("div");
    nav.className = "nav-left";

    logo.before(nav);
    nav.appendChild(logo);

    nav.insertAdjacentHTML("afterbegin", `
        <button id="menuToggle"
                class="hamburger"
                aria-label="Navigation"
                aria-expanded="false"
                aria-controls="navigationMenu">
            ☰
        </button>

        <nav id="navigationMenu"
     class="navigation-menu"
     aria-label="Workspace navigation">

    <div class="sidebar-brand">
    <span class="sidebar-logo">Stories<span class="brand-period">.</span></span>
</div>

<div class="sidebar-search">
    <i data-lucide="search"></i>
    <input
        type="search"
        id="sidebarSearch"
        placeholder="Search navigation..."
        aria-label="Search navigation"
        autocomplete="off"
    >
</div>

<h4>Workspace</h4>

    <a href="/home/">Home</a>
    <a href="/projects">My Products</a>
    <a href="/about">About</a>
    <div id="pinnedProducts"></div>
    <div id="projectNavigation"></div>
    <div id="pageActions"></div>
</nav>
`);

const button = document.getElementById("menuToggle");
    const menu = document.getElementById("navigationMenu");
    const projectNav = document.getElementById("projectNavigation");
    const actions = document.getElementById("pageActions");

    // Highlight the current workspace page
menu.querySelectorAll("a[href]").forEach(link => {
    const linkPath = new URL(link.href).pathname
        .replace(/\/index\.html$/, "")
        .replace(/\/$/, "");

    const isActive = linkPath === currentPage;

    link.classList.toggle("active", isActive);

    if (isActive) {
        link.setAttribute("aria-current", "page");
    }
});

// Sidebar navigation search
const sidebarSearch = document.getElementById("sidebarSearch");

sidebarSearch?.addEventListener("input", () => {
    const query = sidebarSearch.value.trim().toLowerCase();

    menu.querySelectorAll("a[href], #pageActions button").forEach(item => {
        const matches = item.textContent.toLowerCase().includes(query);

        item.hidden = !matches;
    });
});
    const oldContainers = new Set();

    // Move existing buttons without removing their functionality
    function moveControl(control, destination) {
        oldContainers.add(control.parentElement);
        destination.appendChild(control);
    }

    // Project navigation
    if (projectId) {
        projectNav.innerHTML = "<hr><h4>Project Navigation</h4>";

        const pages = [
            ["Product Backlog", "/product-backlog", ["switchProductBtn"]],
            ["Sprint Backlog", "/sprint-backlog", ["switchSprintBtn", "backToSprintBtn"]],
            ["Metrics", "/metrics", ["switchMetricsBtn"]],
            ["Team Notes", "/team-notes", ["switchTeamNotesBtn"]],
            ["Sprint History", "/sprint-history", ["sprintHistoryBtn"]]
        ];

        pages.forEach(([name, path, ids]) => {
            const existing = ids
                .map(id => document.getElementById(id))
                .find(Boolean);

            const link = existing || document.createElement("a");

            link.textContent = name;
            link.href = `${path}?project=${encodeURIComponent(projectId)}`;

            if (currentPage === path) {
                link.classList.add("active");
                link.setAttribute("aria-current", "page");
            }

            if (existing) {
                moveControl(existing, projectNav);
            } else {
                projectNav.appendChild(link);
            }
        });
    }

    // Page-specific actions
    const actionButtons = [
        "openCreateProject",
        "openCreateModal",
        "newNoteBtn",
        "exportJsonBtn",
        "importJsonBtn",
        "exportMdBtn",
        "exportPdfBtn",
        "completeSprintBtn"
    ];

    actionButtons.forEach(id => {
        const action = document.getElementById(id);

        if (action) {
            moveControl(action, actions);
        }
    });

    if (actions.children.length > 0) {
        actions.insertAdjacentHTML(
            "afterbegin",
            "<hr><h4>Page Actions</h4>"
        );
    }

    // Hide old empty button containers
    oldContainers.forEach(container => {
        const remaining = [...container.children].filter(
            child => !child.classList.contains("hidden")
                     && !child.hidden
        );

        if (remaining.length === 0) {
            container.style.display = "none";
        }
    });

   // Sidebar navigation controls
function setMenu(open) {
    const isDesktop = window.innerWidth >= 1024;
    const collapsed = isDesktop && !open;

    document.body.classList.toggle(
        "sidebar-open", isDesktop || open
    );

    document.body.classList.toggle(
        "sidebar-collapsed", collapsed
    );

    menu.hidden = isDesktop ? false : !open;

    button.innerHTML = isDesktop
        ? '<i data-lucide="panel-left"></i>'
        : open
            ? '<i data-lucide="x"></i>'
            : '<i data-lucide="menu"></i>';

    button.setAttribute("aria-expanded", open);
    button.setAttribute(
        "aria-label",
        open ? "Collapse navigation" : "Expand navigation"
    );

    window.lucide?.createIcons();
}

button.addEventListener("click", (event) => {
    event.stopPropagation();

    if (window.innerWidth >= 1024) {
        const collapsed = document.body.classList.contains(
            "sidebar-collapsed"
        );

        setMenu(collapsed);

        localStorage.setItem(
            "storiesSidebarCollapsed",
            String(!collapsed)
        );
    } else {
        setMenu(menu.hidden);
    }
});

    menu.addEventListener("click", event => {
    if (window.innerWidth >= 1024) return;

    if (event.target.closest("a, button:not(:disabled)")) {
        setMenu(false);
    }
    });

    document.addEventListener("click", event => {
    if (window.innerWidth >= 1024) return;

    if (!nav.contains(event.target)) {
        setMenu(false);
    }
    });

    document.addEventListener("keydown", event => {
        if (event.key === "Escape" && !menu.hidden) {
            setMenu(false);
            button.focus();
        }
    });

    // Navigation icons
const navIcons = {
    "Home": "house",
    "My Products": "folder-open",
    "About": "info",
    "Product Backlog": "list",
    "Sprint Backlog": "layers",
    "Metrics": "chart-no-axes-column",
    "Team Notes": "notebook-pen",
    "Sprint History": "history",
    "Create Product": "folder-plus",
    "Create User Story": "plus",
    "Export JSON": "download",
    "Import JSON": "upload",
    "Export PDF": "download",
    "Export MD": "file-text",
    "Complete Sprint": "circle-check",
    "+ Create Note": "notebook-pen"
};

menu.querySelectorAll("a, button").forEach(item => {
    const label = item.textContent.trim();
    const icon = navIcons[label];

    if (icon) {
        item.insertAdjacentHTML(
            "afterbegin",
            `<i data-lucide="${icon}" aria-hidden="true"></i>`
        );
    }
});

// Desktop header navigation
const desktopNav = document.createElement("nav");
desktopNav.className = "desktop-nav";
desktopNav.setAttribute("aria-label", "Quick navigation");

nav.after(desktopNav);

const shortcuts = projectId
    ? [
        ...projectNav.querySelectorAll("a"),
        ...actions.querySelectorAll("button")
    ]
    : [
        ...menu.querySelectorAll("a"),
        ...actions.querySelectorAll("button")
    ];

shortcuts.forEach(original => {
    const shortcut = original.cloneNode(true);

    shortcut.removeAttribute("id");
    shortcut.className = "header-shortcut";

    if (original.classList.contains("active")) {
        shortcut.classList.add("active");
    }

    desktopNav.appendChild(shortcut);

    if (original.tagName === "BUTTON") {
        shortcut.type = "button";

        shortcut.addEventListener("click", () => {
            original.click();
        });
    }

    const sync = () => {
        if (original.tagName === "BUTTON") {
            shortcut.disabled = original.disabled;
        }

        if (original.tagName === "A") {
            shortcut.href = original.href;
        }

        shortcut.hidden =
            original.hidden ||
            original.classList.contains("hidden") ||
            original.style.display === "none";
    };

    sync();

    new MutationObserver(sync).observe(original, {
        attributes: true,
        attributeFilter: [
            "disabled",
            "href",
            "hidden",
            "class",
            "style"
        ]
    });
});

// Restore saved sidebar preference
function initializeSidebar() {
    const isDesktop = window.innerWidth >= 1024;

    const savedCollapsed =
        localStorage.getItem("storiesSidebarCollapsed") === "true";

    setMenu(isDesktop && !savedCollapsed);
}

// Custom navigation tooltips
const sidebarTooltip = document.createElement("div");
sidebarTooltip.className = "sidebar-tooltip";
sidebarTooltip.setAttribute("aria-hidden", "true");
document.body.appendChild(sidebarTooltip);

menu.querySelectorAll("a, button").forEach(item => {
    const label = item.textContent.trim();

    if (!label) return;

    if (!item.hasAttribute("aria-label")) {
        item.setAttribute("aria-label", label);
    }

    item.removeAttribute("title");

    function showTooltip() {
        if (!document.body.classList.contains("sidebar-collapsed")) {
            return;
        }

        const rect = item.getBoundingClientRect();

        sidebarTooltip.textContent = label;
        sidebarTooltip.style.left = `${rect.right + 16}px`;
        sidebarTooltip.style.top = `${rect.top + rect.height / 2}px`;
        sidebarTooltip.classList.add("visible");
    }

    function hideTooltip() {
        sidebarTooltip.classList.remove("visible");
    }

    item.addEventListener("mouseenter", showTooltip);
    item.addEventListener("mouseleave", hideTooltip);
    item.addEventListener("focus", showTooltip);
    item.addEventListener("blur", hideTooltip);
});

button.addEventListener("click", () => {
    sidebarTooltip.classList.remove("visible");
});

// Render pinned products in the sidebar
function renderPinnedProducts() {
    const container = document.getElementById("pinnedProducts");

    if (!container) return;

    container.replaceChildren();

    const uid = window.storiesUserUid;

    if (!uid) return;

    const pinnedProducts = JSON.parse(
        localStorage.getItem(`storiesPinnedProducts_${uid}`) || "[]"
    );

    if (pinnedProducts.length === 0) return;

    const divider = document.createElement("hr");
    const heading = document.createElement("h4");

    heading.textContent = "Pinned Products";

    container.append(divider, heading);

    pinnedProducts.forEach(product => {
        const link = document.createElement("a");

        link.href = `/product-backlog?project=${encodeURIComponent(product.id)}`;
        link.title = product.name;
        link.setAttribute("aria-label", product.name);

        const icon = document.createElement("i");
        icon.setAttribute("data-lucide", "pin");

        const label = document.createElement("span");
        label.textContent = product.name;

        link.append(icon, label);
        container.appendChild(link);
    });

    window.lucide?.createIcons();
}

window.addEventListener(
    "pinnedProductsChanged",
    renderPinnedProducts
);

renderPinnedProducts();



initializeSidebar();

// Handle desktop and mobile screen changes
const sidebarBreakpoint = window.matchMedia("(min-width: 1024px)");

sidebarBreakpoint.addEventListener("change", initializeSidebar);
window.lucide?.createIcons();
})();