import { getRecentProducts } from "./recent-products.js";

import { auth, db } from "./firebase.js";

import {
    collection,
    doc,
    getDoc,
    getDocs,
    query,
    where
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

import {
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

onAuthStateChanged(auth, async (user) => {

    if (!user) {
        window.location.replace("/");
        return;
    }

    try {

        // Personalized greeting
        const userSnap = await getDoc(
            doc(db, "users", user.uid)
        );

        if (userSnap.exists()) {

            const username = userSnap.data().usernameLower;

            const profileSnap = await getDoc(
                doc(db, "usernames", username)
            );

            if (profileSnap.exists()) {
                const name = profileSnap.data().displayName;

                document.getElementById("homeGreeting")
                    .textContent = `Welcome back, ${name}.`;
            }
        }

        // Load owned and shared products
        const [owned, shared] = await Promise.all([

            getDocs(query(
                collection(db, "projects"),
                where("ownerUid", "==", user.uid)
            )),

            getDocs(query(
                collection(db, "projects"),
                where("sharedWith", "array-contains", user.uid)
            ))

        ]);

        const products = new Map();

        [...owned.docs, ...shared.docs].forEach(product => {
            products.set(product.id, product.data());
        });

        // Update total product count
        document.getElementById("totalProducts")
            .textContent = products.size;
        // Calculate completed sprint tasks
            let completedCount = 0;

            const sprintSnapshots = await Promise.all(
                 [...products.keys()].map(id =>
                    getDocs(
                    collection(db, "projects", id, "sprint-backlog")
        )
    )
);

sprintSnapshots.forEach(snapshot => {
    snapshot.forEach(task => {
        if (task.data().status === "Done") {
            completedCount++;
        }
    });
});

document.getElementById("completedTasks")
    .textContent = completedCount; 
    // Calculate active sprints
let activeSprintCount = 0;

const now = new Date();

products.forEach(product => {

    if (!product.sprintStartDate || !product.sprintEndDate) {
        return;
    }

    const start = new Date(
        product.sprintStartDate.length === 10
            ? product.sprintStartDate + "T00:00"
            : product.sprintStartDate
    );

    const end = new Date(
        product.sprintEndDate.length === 10
            ? product.sprintEndDate + "T23:59"
            : product.sprintEndDate
    );

    if (now >= start && now <= end) {
        activeSprintCount++;
    }

});

document.getElementById("activeSprints")
    .textContent = activeSprintCount;   
    // Calculate my unfinished sprint tasks
let myTaskCount = 0;

const myName = document.getElementById("homeGreeting")
    .textContent
    .replace("Welcome back, ", "")
    .replace(/\.$/, "")
    .trim()
    .toLowerCase();

sprintSnapshots.forEach(snapshot => {

    snapshot.forEach(task => {

        const data = task.data();

        const assigned = String(data.assigned || "")
            .trim()
            .toLowerCase();

        if (
            assigned === myName &&
            data.status !== "Done"
        ) {
            myTaskCount++;
        }

    });

});

document.getElementById("assignedTasks")
    .textContent = myTaskCount;
    // Display assigned tasks
const myTasksList = document.getElementById("myTasksList");

myTasksList.replaceChildren();

sprintSnapshots.forEach((snapshot, index) => {

    const projectId = [...products.keys()][index];
    const product = products.get(projectId);

    snapshot.forEach(task => {

        const data = task.data();

        const assigned = String(data.assigned || "")
            .trim()
            .toLowerCase();

        if (assigned !== myName || data.status === "Done") {
            return;
        }

        const link = document.createElement("a");

        link.className = "dashboard-task";
        link.href = `/sprint-backlog?project=${encodeURIComponent(projectId)}`;

        const title = document.createElement("strong");
        title.textContent = data.description || "Untitled task";

        const details = document.createElement("span");
        details.textContent = `${product.projectName} · ${data.status || "Not Done"}`;

        link.append(title, details);
        myTasksList.appendChild(link);

    });

});

if (myTaskCount === 0) {
    myTasksList.textContent = "No unfinished tasks assigned to you.";
}

const myTasksCard = document.getElementById("myTasksCard");
const myTasksSection = document.getElementById("myTasksSection");

// Dashboard card navigation
const dashboardPanels = [
    ["myTasksCard", "myTasksSection"],
    ["activeSprintsCard", "activeSprintsSection"],
    ["completedTasksCard", "completedTasksSection"]
];

dashboardPanels.forEach(([cardId, sectionId]) => {

    const card = document.getElementById(cardId);
    const section = document.getElementById(sectionId);

    card.onclick = () => {

        const wasOpen = !section.hidden;

        // Close all dashboard sections
        dashboardPanels.forEach(([otherCard, otherSection]) => {

            document.getElementById(otherSection).hidden = true;

            document.getElementById(otherCard)
                .setAttribute("aria-expanded", "false");

        });

        // Open the selected section
        if (!wasOpen) {

            section.hidden = false;

            card.setAttribute("aria-expanded", "true");

        }

    };

});
// Display completed tasks
const completedList = document.getElementById("completedTasksList");

completedList.replaceChildren();

sprintSnapshots.forEach((snapshot, index) => {

    const projectId = [...products.keys()][index];
    const product = products.get(projectId);

    snapshot.forEach(task => {

        const data = task.data();

        if (data.status !== "Done") return;

        const link = document.createElement("a");

        link.className = "dashboard-task";

        link.href = `/sprint-backlog?project=${encodeURIComponent(projectId)}`;

        const title = document.createElement("strong");
        title.textContent = data.description || "Untitled task";

        const details = document.createElement("span");
        details.textContent = `${product.projectName} · Completed`;

        link.append(title, details);
        completedList.appendChild(link);

    });

});

if (completedCount === 0) {
    completedList.textContent = "No completed tasks yet.";
}
// Display active sprints
const activeList = document.getElementById("activeSprintsList");

activeList.replaceChildren();

products.forEach((product, id) => {

    if (!product.sprintStartDate || !product.sprintEndDate) {
        return;
    }

    const start = new Date(
        product.sprintStartDate.length === 10
            ? product.sprintStartDate + "T00:00"
            : product.sprintStartDate
    );

    const end = new Date(
        product.sprintEndDate.length === 10
            ? product.sprintEndDate + "T23:59"
            : product.sprintEndDate
    );

    if (!(now >= start && now <= end)) return;

    const link = document.createElement("a");

    link.className = "dashboard-task";
    link.href = `/sprint-backlog?project=${encodeURIComponent(id)}`;

    const title = document.createElement("strong");
    title.textContent = product.projectName;

    const details = document.createElement("span");
    details.textContent = `${start.toLocaleDateString()} – ${end.toLocaleDateString()}`;

    link.append(title, details);
    activeList.appendChild(link);

});

if (activeSprintCount === 0) {
    activeList.textContent = "No active sprints at the moment.";
}

        // Display product shortcuts
const recentProducts = document.getElementById("recentProducts");

recentProducts.replaceChildren();

const recentVisits = getRecentProducts(user.uid)
    .filter(visit => products.has(visit.id));

recentVisits.forEach(visit => {

    const id = visit.id;
    const product = products.get(id);

            const link = document.createElement("a");

            link.className = "dashboard-action";

            link.href = `/product-backlog?project=${encodeURIComponent(id)}`;

            const icon = document.createElement("i");
            icon.setAttribute("data-lucide", "folder");

            const name = document.createElement("span");
            name.textContent = product.projectName;

           link.classList.add("recent-product-card");

const details = document.createElement("div");
details.className = "recent-product-details";

const timestamp = document.createElement("span");
timestamp.className = "recent-product-time";

timestamp.textContent = "Opened " +
    new Date(visit.visitedAt).toLocaleString();

details.append(name, timestamp);

link.append(icon, details);

// Label the most recently opened product
if (visit === recentVisits[0]) {
    const label = document.createElement("span");
    label.className = "recent-product-label";
    label.textContent = "Most Recent";
    link.appendChild(label);
}

const arrow = document.createElement("i");
arrow.setAttribute("data-lucide", "chevron-right");
arrow.className = "recent-product-arrow";

link.appendChild(arrow);

            recentProducts.appendChild(link);

        });

        if (recentVisits.length === 0) {
    recentProducts.textContent =
        "Your recently opened products will appear here.";
}

        window.lucide?.createIcons();

    } catch (error) {
        console.error("Dashboard loading error:", error);

        document.getElementById("recentProducts")
            .textContent = "Unable to load products.";
    }

});