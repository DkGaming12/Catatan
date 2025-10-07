document.addEventListener("DOMContentLoaded", () => {
  const taskForm = document.getElementById("task-form");
  const taskInput = document.getElementById("task-input");
  const deadlineInput = document.getElementById("deadline-input");
  const taskList = document.getElementById("task-list");
  const filterButtons = document.querySelectorAll(".filter-btn");

  let tasks = JSON.parse(localStorage.getItem("tasks")) || [];
  let currentFilter = "all";

  // Minta izin notifikasi saat halaman dimuat
  requestNotificationPermission();

  // Fungsi untuk merender (menampilkan) tugas ke layar
  const renderTasks = () => {
    taskList.innerHTML = "";
    const filteredTasks = tasks.filter((task) => {
      if (currentFilter === "active") return !task.completed;
      if (currentFilter === "completed") return task.completed;
      return true; // untuk filter 'all'
    });

    if (filteredTasks.length === 0) {
      taskList.innerHTML =
        '<li><p style="text-align:center; color:#888;">Belum ada tugas.</p></li>';
      return;
    }

    filteredTasks.forEach((task) => {
      const li = document.createElement("li");
      li.className = `task-item ${task.completed ? "completed" : ""}`;
      li.dataset.id = task.id;

      const daysLeft = calculateDaysLeft(task.deadline);
      const deadlineText = formatDeadlineText(daysLeft);
      const deadlineClass = getDeadlineClass(daysLeft);

      // --- PERUBAHAN FORMAT TANGGAL KE VERSI INDONESIA LENGKAP ---
      const options = {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      };
      const formattedDate = new Date(task.deadline).toLocaleDateString(
        "id-ID",
        options
      );
      // --- BATAS PERUBAHAN ---

      li.innerHTML = `
                <div class="task-content">
                    <input type="checkbox" class="task-checkbox" ${
                      task.completed ? "checked" : ""
                    }>
                    <div class="task-details">
                        <span class="task-text">${task.text}</span>
                        <span class="task-deadline">
                            Deadline: ${formattedDate}
                            <span class="days-left ${deadlineClass}">(${deadlineText})</span>
                        </span>
                    </div>
                </div>
                <button class="delete-btn">Hapus</button>
            `;
      taskList.appendChild(li);
    });
  };

  // Fungsi untuk menyimpan tugas ke Local Storage
  const saveTasks = () => {
    localStorage.setItem("tasks", JSON.stringify(tasks));
  };

  // Hitung sisa hari dari deadline
  const calculateDaysLeft = (deadline) => {
    const today = new Date();
    const deadlineDate = new Date(deadline);
    // Reset waktu ke 00:00:00 untuk perbandingan hari yang akurat
    today.setHours(0, 0, 0, 0);
    deadlineDate.setHours(0, 0, 0, 0);
    const diffTime = deadlineDate - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  // Format teks sisa hari
  const formatDeadlineText = (daysLeft) => {
    if (daysLeft < 0) {
      return `Terlewat ${Math.abs(daysLeft)} hari`;
    } else if (daysLeft === 0) {
      return "Deadline hari ini!";
    } else if (daysLeft === 1) {
      return "Sisa 1 hari lagi";
    } else {
      return `Sisa ${daysLeft} hari lagi`;
    }
  };

  // Tentukan kelas CSS berdasarkan sisa hari
  const getDeadlineClass = (daysLeft) => {
    if (daysLeft < 1) return "danger";
    if (daysLeft <= 3) return "warning";
    return "safe";
  };

  // Event handler untuk menambah tugas
  taskForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const taskText = taskInput.value.trim();
    const deadline = deadlineInput.value;

    if (taskText === "" || deadline === "") return;

    const newTask = {
      id: Date.now(),
      text: taskText,
      deadline: deadline,
      completed: false,
    };

    tasks.push(newTask);
    saveTasks();
    renderTasks();
    taskForm.reset();
  });

  // Event handler untuk checklist (selesai) dan hapus
  taskList.addEventListener("click", (e) => {
    const target = e.target;
    const parentLi = target.closest(".task-item");
    if (!parentLi) return;

    const taskId = Number(parentLi.dataset.id);

    if (target.classList.contains("delete-btn")) {
      tasks = tasks.filter((task) => task.id !== taskId);
    }

    if (target.classList.contains("task-checkbox")) {
      tasks = tasks.map((task) =>
        task.id === taskId ? { ...task, completed: !task.completed } : task
      );
    }

    saveTasks();
    renderTasks();
  });

  // Event handler untuk tombol filter
  filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      filterButtons.forEach((btn) => btn.classList.remove("active"));
      button.classList.add("active");
      currentFilter = button.dataset.filter;
      renderTasks();
    });
  });

  // --- LOGIKA NOTIFIKASI ---

  // Fungsi untuk meminta izin notifikasi dari pengguna
  function requestNotificationPermission() {
    if ("Notification" in window) {
      if (
        Notification.permission !== "granted" &&
        Notification.permission !== "denied"
      ) {
        Notification.requestPermission().then((permission) => {
          if (permission === "granted") {
            console.log("Izin notifikasi diberikan.");
          }
        });
      }
    }
  }

  // Fungsi untuk menampilkan notifikasi
  function showNotification(title, body) {
    if ("Notification" in window && Notification.permission === "granted") {
      new Notification(title, { body: body });
    }
  }

  // Fungsi untuk memeriksa deadline dan mengirim notifikasi jika perlu
  function checkDeadlines() {
    const todayTasks = tasks.filter(
      (task) => !task.completed && calculateDaysLeft(task.deadline) === 0
    );
    const tomorrowTasks = tasks.filter(
      (task) => !task.completed && calculateDaysLeft(task.deadline) === 1
    );

    if (todayTasks.length > 0) {
      showNotification(
        "🚨 Deadline Hari Ini!",
        `Ada ${todayTasks.length} tugas yang harus diselesaikan hari ini.`
      );
    }

    if (tomorrowTasks.length > 0) {
      showNotification(
        "🔔 Pengingat Tugas",
        `Ada ${tomorrowTasks.length} tugas yang deadline-nya besok.`
      );
    }
  }

  // Render tugas dan periksa deadline saat halaman dimuat
  renderTasks();
  checkDeadlines();
});
