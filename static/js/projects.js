import { auth, db } from "../js/firebase.js";
import {
  collection,
  doc,
  getDocs,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  deleteField,
  query,
  where,
  arrayRemove
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { showPopup } from "./popup.js";
import { showLoading, hideLoading } from "./loading.js";
import { sendShareRequest } from "./sharing.js";
import { currentUserInfo } from "./auth-state.js";

const projectList        = document.getElementById("projectList");
const createProjectModal = document.getElementById("createProjectModal");
const deleteProjectModal = document.getElementById("deleteProjectModal");
const renameProjectModal = document.getElementById("renameProjectModal");
const renameProjectNameInput = document.getElementById("renameProjectNameInput");
const saveRenameProjectBtn = document.getElementById("saveRenameProjectBtn");
const cancelRenameProjectBtn = document.getElementById("cancelRenameProjectBtn");
const shareProjectModal  = document.getElementById("shareProjectModal");
const projectNameInput   = document.getElementById("projectNameInput");
const shareEmailInput    = document.getElementById("shareEmailInput");
const openCreateProjectBtn    = document.getElementById("openCreateProject");
const saveProjectBtn          = document.getElementById("saveProjectBtn");
const closeProjectModalBtn    = document.getElementById("closeProjectModal");
const confirmDeleteProjectBtn = document.getElementById("confirmDeleteProject");
const cancelDeleteProjectBtn  = document.getElementById("cancelDeleteProject");
const confirmShareBtn         = document.getElementById("confirmShareBtn");
const cancelShareBtn          = document.getElementById("cancelShareBtn");

let currentUserUid = null;
let projectToDelete = null;
let projectToShare  = null;
let projectToRename = null;

// Load projects on auth
onAuthStateChanged(auth, async (user) => {
  if (!user) return;
  currentUserUid = user.uid;
  await loadProjects();
});

// Fetch owned + shared projects and render cards
async function loadProjects() {
  if (!currentUserUid) return;
  showLoading();
  projectList.innerHTML = "";

  const [ownedSnap, sharedSnap] = await Promise.all([
    getDocs(query(collection(db, "projects"), where("ownerUid", "==", currentUserUid))),
    getDocs(query(collection(db, "projects"), where("sharedWith", "array-contains", currentUserUid)))
  ]);

  ownedSnap.forEach(d => addProjectCard(d.id, d.data().projectName, true, d.data().owner));
  sharedSnap.forEach(d => addProjectCard(d.id, d.data().projectName, false, d.data().owner));

  window.lucide?.createIcons();

filterProducts();

hideLoading();
}

// Product search and filters
let activeProductFilter = "all";

function filterProducts() {
    const query = document.getElementById("productSearch")
        .value.trim().toLowerCase();

    document.querySelectorAll("#projectList .project-card").forEach(card => {
        const name = card.querySelector(".project-name")
            .textContent.toLowerCase();

        const ownership = card.dataset.ownership;

        const isPinned = card.querySelector(".pin")
            ?.classList.contains("pinned");

        const matchesSearch = name.includes(query);

        const matchesFilter =
            activeProductFilter === "all" ||
            activeProductFilter === ownership ||
            (activeProductFilter === "pinned" && isPinned);

        card.hidden = !(matchesSearch && matchesFilter);
    });
}

document.querySelectorAll(".product-filter").forEach(button => {
    button.addEventListener("click", () => {
        document.querySelectorAll(".product-filter").forEach(btn => {
            btn.classList.remove("active");
        });

        button.classList.add("active");
        activeProductFilter = button.dataset.filter;

        filterProducts();
    });
});

document.getElementById("productSearch")
    ?.addEventListener("input", filterProducts);

// Close product menus when clicking outside
document.addEventListener("click", (e) => {
    if (e.target.closest(".project-menu-wrapper")) return;

    document.querySelectorAll(".project-dropdown").forEach(menu => {
        menu.hidden = true;
    });

    document.querySelectorAll(".project-menu-toggle").forEach(button => {
        button.setAttribute("aria-expanded", "false");
    });
});

function addProjectCard(projectId, name, isOwner, ownerName) {
  const card = document.createElement("div");
  card.classList.add("project-card");
  card.dataset.projectId = projectId;
  card.dataset.ownership = isOwner ? "owned" : "shared";

  card.innerHTML = `
    <div class="project-info">
        <div class="project-icon">
            <i data-lucide="${isOwner ? "layers" : "folder"}"></i>
        </div>

        <div class="project-details">
            <h3 class="project-name"></h3>
            <p class="project-type"></p>
        </div>
    </div>

    <div class="project-actions">
        <button class="project-btn pin"
                type="button"
                title="Pin product"
                aria-label="Pin product">
            <i data-lucide="pin"></i>
        </button>

        <div class="project-menu-wrapper">
            <button class="project-menu-toggle"
                    type="button"
                    title="Product actions"
                    aria-label="Product actions"
                    aria-expanded="false">
                <i data-lucide="ellipsis"></i>
            </button>

            <div class="project-dropdown" hidden>
                ${isOwner
                    ? `
                    <button class="project-btn share">
                        <i data-lucide="share-2"></i>
                        Share product
                    </button>

                    <button class="project-btn rename">
                        <i data-lucide="pencil"></i>
                        Rename product
                    </button>

                    <hr>

                    <button class="project-btn delete">
                        <i data-lucide="trash-2"></i>
                        Delete product
                    </button>
                    `
                    : `
                    <button class="project-btn leave">
                        <i data-lucide="log-out"></i>
                        Leave project
                    </button>
                    `
                }
            </div>
        </div>
    </div>
`;

card.querySelector(".project-name").textContent = name;

card.querySelector(".project-type").textContent =
    isOwner ? "Owner" : `Shared by: ${ownerName}`;

// Product dropdown menu
const menuToggle = card.querySelector(".project-menu-toggle");
const dropdown = card.querySelector(".project-dropdown");

menuToggle.addEventListener("click", (e) => {
    e.stopPropagation();

    const wasOpen = !dropdown.hidden;

    document.querySelectorAll(".project-dropdown").forEach(menu => {
        menu.hidden = true;
    });

    document.querySelectorAll(".project-menu-toggle").forEach(btn => {
        btn.setAttribute("aria-expanded", "false");
    });

    dropdown.hidden = wasOpen;
    menuToggle.setAttribute("aria-expanded", String(!wasOpen));
});

dropdown.addEventListener("click", (e) => {
    e.stopPropagation();
    dropdown.hidden = true;
    menuToggle.setAttribute("aria-expanded", "false");
});

// Pin and unpin products
const pinButton = card.querySelector(".pin");
const pinKey = `storiesPinnedProducts_${currentUserUid}`;

let pinnedProducts = JSON.parse(
    localStorage.getItem(pinKey) || "[]"
);

function updatePinButton() {
    const isPinned = pinnedProducts.some(
        product => product.id === projectId
    );

    pinButton.classList.toggle("pinned", isPinned);
    pinButton.title = isPinned ? "Unpin product" : "Pin product";
    pinButton.setAttribute("aria-label", pinButton.title);
    pinButton.setAttribute("aria-pressed", String(isPinned));
    filterProducts();
}

updatePinButton();

pinButton.addEventListener("click", (e) => {
    e.stopPropagation();

    pinnedProducts = JSON.parse(
        localStorage.getItem(pinKey) || "[]"
    );

    if (pinnedProducts.some(product => product.id === projectId)) {
        pinnedProducts = pinnedProducts.filter(
            product => product.id !== projectId
        );
    } else {
        pinnedProducts.push({
            id: projectId,
            name: name
        });
    }

    localStorage.setItem(
        pinKey,
        JSON.stringify(pinnedProducts)
    );

    updatePinButton();

    window.dispatchEvent(new Event("pinnedProductsChanged"));
});


  card.addEventListener("click", () => {
    window.location.href = `/product-backlog?project=${projectId}`;
  });

  card.querySelector(".share")?.addEventListener("click", (e) => {
    e.stopPropagation();
    projectToShare = projectId;
    shareEmailInput.value = "";
    shareProjectModal.classList.remove("hidden");
  });

  card.querySelector(".rename")?.addEventListener("click", (e) => {
    e.stopPropagation();

    projectToRename = projectId;
    renameProjectNameInput.value = name;
    renameProjectModal.classList.remove("hidden");
  });

  card.querySelector(".delete")?.addEventListener("click", (e) => {
    e.stopPropagation();
    projectToDelete = projectId;
    deleteProjectModal.classList.remove("hidden");
  });

  card.querySelector(".leave")?.addEventListener("click", (e) => {
    e.stopPropagation();
    showPopup("Leave Project?", "Are you sure you want to leave this project? You will lose access.");
    document.getElementById("popupCloseBtn").onclick = async () => {
      document.getElementById("customPopup").classList.add("hidden");
      await leaveProject(projectId);
    };
  });

  projectList.appendChild(card);
}

async function leaveProject(projectId) {
  const user = auth.currentUser;
  if (!user) return;

  await updateDoc(doc(db, "projects", projectId), {
    sharedWith: arrayRemove(user.uid),
    [`sharedWithNames.${user.uid}`]: deleteField()
  });

  window.location.href = "/projects";
}

// Share modal
cancelShareBtn.onclick = () => {
  projectToShare = null;
  shareProjectModal.classList.add("hidden");
};

confirmShareBtn.onclick = async () => {
  if (!projectToShare) return;
  const ident = shareEmailInput.value.trim();
  if (!ident) return;
  await sendShareRequest(projectToShare, ident);
  shareProjectModal.classList.add("hidden");
  projectToShare = null;
};

// Delete modal
cancelDeleteProjectBtn.onclick = () => {
  projectToDelete = null;
  deleteProjectModal.classList.add("hidden");
};

confirmDeleteProjectBtn.onclick = async () => {
  if (!projectToDelete) return;
  await deleteDoc(doc(db, "projects", projectToDelete));
  deleteProjectModal.classList.add("hidden");
  projectToDelete = null;
  loadProjects();
};

// Create modal
openCreateProjectBtn.onclick = () => {
  projectNameInput.value = "";
  createProjectModal.classList.remove("hidden");
};

closeProjectModalBtn.onclick = () => {
  createProjectModal.classList.add("hidden");
};

saveProjectBtn.onclick = async () => {
  const name = projectNameInput.value.trim();
  if (!name || !currentUserInfo?.usernameLower) return;

  const user = auth.currentUser;
  if (!user) return;

  const { usernameLower } = currentUserInfo;
  const usernameSnap = await getDoc(doc(db, "usernames", usernameLower));
  if (!usernameSnap.exists()) return;

  const displayName = usernameSnap.data().displayName || usernameLower;
  const newRef = doc(collection(db, "projects"));

  await setDoc(newRef, {
    projectName: name,
    owner: displayName,
    ownerUid: user.uid,
    ownerUsernameLower: usernameLower,
    latestStoryId: 0,
    sharedWith: [],
    sharedWithNames: {}
  });

  await Promise.all([
    setDoc(doc(db, "projects", newRef.id, "product-backlog", "_placeholder"), { placeholder: true }),
    setDoc(doc(db, "projects", newRef.id, "sprint-backlog", "_placeholder"), { placeholder: true })
  ]);

  createProjectModal.classList.add("hidden");
  loadProjects();
};

// Rename project modal
  cancelRenameProjectBtn.onclick = () => {
    projectToRename = null;
    renameProjectModal.classList.add("hidden");
  };

  saveRenameProjectBtn.onclick = async () => {
    if (!projectToRename) return;

    const newName = renameProjectNameInput.value.trim();

    if (!newName) {
      showPopup("Invalid Name", "Please enter a product name.");
      return;
    }

    await updateDoc(doc(db, "projects", projectToRename), {
      projectName: newName
    });

    renameProjectModal.classList.add("hidden");
    projectToRename = null;

    await loadProjects();
  };