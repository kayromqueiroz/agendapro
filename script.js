const services = {
  Corte: { duration: 40, price: 45 },
  Barba: { duration: 30, price: 30 },
  "Corte + barba": { duration: 70, price: 70 },
  Sobrancelha: { duration: 20, price: 20 },
};

const form = document.querySelector("#appointment-form");
const clientNameInput = document.querySelector("#client-name");
const clientPhoneInput = document.querySelector("#client-phone");
const serviceInput = document.querySelector("#service");
const statusInput = document.querySelector("#status");
const dateInput = document.querySelector("#date");
const timeInput = document.querySelector("#time");
const notesInput = document.querySelector("#notes");
const formTitle = document.querySelector("#form-title");
const submitButton = document.querySelector("#submit-button");
const cancelEditButton = document.querySelector("#cancel-edit");
const formMessage = document.querySelector("#form-message");
const clearButton = document.querySelector("#clear-appointments");

const appointmentList = document.querySelector("#appointment-list");
const serviceList = document.querySelector("#service-list");
const searchFilter = document.querySelector("#search-filter");
const dateFilter = document.querySelector("#date-filter");
const statusFilter = document.querySelector("#status-filter");
const scheduleBoard = document.querySelector("#schedule-board");

const selectedDayLabel = document.querySelector("#selected-day-label");
const totalAppointmentsEl = document.querySelector("#total-appointments");
const expectedRevenueEl = document.querySelector("#expected-revenue");
const completedCountEl = document.querySelector("#completed-count");
const freeSlotsEl = document.querySelector("#free-slots");

let editingAppointmentId = null;
let appointments = JSON.parse(localStorage.getItem("agendapro:appointments")) || [
  {
    id: crypto.randomUUID(),
    clientName: "Rafael Costa",
    clientPhone: "(11) 98888-1122",
    service: "Corte",
    status: "confirmed",
    date: new Date().toISOString().slice(0, 10),
    time: "09:30",
    notes: "Cliente prefere degradê baixo.",
  },
  {
    id: crypto.randomUUID(),
    clientName: "Bruno Martins",
    clientPhone: "(11) 97777-3344",
    service: "Corte + barba",
    status: "completed",
    date: new Date().toISOString().slice(0, 10),
    time: "11:00",
    notes: "",
  },
];

const moneyFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

const dateFormatter = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

const statusLabels = {
  confirmed: "Confirmado",
  completed: "Concluido",
  canceled: "Cancelado",
};

const businessHours = [
  "09:00",
  "09:30",
  "10:00",
  "10:30",
  "11:00",
  "11:30",
  "13:00",
  "13:30",
  "14:00",
  "14:30",
  "15:00",
  "15:30",
  "16:00",
  "16:30",
  "17:00",
  "17:30",
];

dateInput.value = new Date().toISOString().slice(0, 10);
dateFilter.value = dateInput.value;
timeInput.value = "09:00";

function saveAppointments() {
  localStorage.setItem("agendapro:appointments", JSON.stringify(appointments));
}

function resetForm() {
  form.reset();
  editingAppointmentId = null;
  formTitle.textContent = "Criar agendamento";
  submitButton.textContent = "Agendar";
  cancelEditButton.classList.add("hidden");
  formMessage.textContent = "";
  formMessage.classList.remove("success");
  dateInput.value = dateFilter.value || new Date().toISOString().slice(0, 10);
  timeInput.value = "09:00";
}

function hasScheduleConflict(appointment) {
  if (appointment.status === "canceled") {
    return false;
  }

  return appointments.some((currentAppointment) => {
    const isSameAppointment = currentAppointment.id === appointment.id;
    const isCanceled = currentAppointment.status === "canceled";
    const isSameSlot = currentAppointment.date === appointment.date && currentAppointment.time === appointment.time;

    return !isSameAppointment && !isCanceled && isSameSlot;
  });
}

function getFilteredAppointments() {
  const searchTerm = searchFilter.value.trim().toLowerCase();
  const selectedDate = dateFilter.value;
  const selectedStatus = statusFilter.value;

  return appointments.filter((appointment) => {
    const matchesSearch =
      searchTerm === "" ||
      appointment.clientName.toLowerCase().includes(searchTerm) ||
      appointment.service.toLowerCase().includes(searchTerm) ||
      appointment.clientPhone.toLowerCase().includes(searchTerm);
    const matchesDate = selectedDate === "" || appointment.date === selectedDate;
    const matchesStatus = selectedStatus === "all" || appointment.status === selectedStatus;

    return matchesSearch && matchesDate && matchesStatus;
  });
}

function updateSummary() {
  const selectedDate = dateFilter.value;
  const dayAppointments = appointments.filter((appointment) => appointment.date === selectedDate);
  const activeAppointments = dayAppointments.filter((appointment) => appointment.status !== "canceled");
  const expectedRevenue = activeAppointments.reduce((sum, appointment) => sum + services[appointment.service].price, 0);
  const completedCount = dayAppointments.filter((appointment) => appointment.status === "completed").length;
  const workingSlots = 18;

  selectedDayLabel.textContent = selectedDate
    ? dateFormatter.format(new Date(`${selectedDate}T00:00:00`))
    : "Todos";
  totalAppointmentsEl.textContent = dayAppointments.length;
  expectedRevenueEl.textContent = moneyFormatter.format(expectedRevenue);
  completedCountEl.textContent = completedCount;
  freeSlotsEl.textContent = Math.max(workingSlots - activeAppointments.length, 0);
}

function renderServices() {
  serviceList.innerHTML = "";

  Object.entries(services).forEach(([name, service]) => {
    const item = document.createElement("article");
    item.className = "service-item";
    item.innerHTML = `
      <div>
        <strong>${name}</strong>
        <span>${service.duration} min</span>
      </div>
      <strong>${moneyFormatter.format(service.price)}</strong>
    `;

    serviceList.appendChild(item);
  });
}

function renderScheduleBoard() {
  const selectedDate = dateFilter.value;
  const dayAppointments = appointments.filter((appointment) => appointment.date === selectedDate);

  scheduleBoard.innerHTML = "";

  businessHours.forEach((time) => {
    const appointment = dayAppointments.find((currentAppointment) => currentAppointment.time === time);
    const slot = document.createElement("article");
    const slotStatus = appointment ? appointment.status : "free";
    const slotClass = appointment?.status === "canceled" ? "slot-canceled" : appointment ? "slot-busy" : "slot-free";

    slot.className = `slot-card ${slotClass}`;
    slot.innerHTML = `
      <strong>${time}</strong>
      <span>${appointment ? `${appointment.clientName} • ${statusLabels[slotStatus]}` : "Livre"}</span>
    `;

    scheduleBoard.appendChild(slot);
  });
}

function renderAppointments() {
  appointmentList.innerHTML = "";
  const filteredAppointments = getFilteredAppointments().sort((a, b) => {
    const firstDate = `${a.date}T${a.time}`;
    const secondDate = `${b.date}T${b.time}`;
    return new Date(firstDate) - new Date(secondDate);
  });

  if (filteredAppointments.length === 0) {
    appointmentList.innerHTML = '<div class="empty-state">Nenhum agendamento encontrado.</div>';
    return;
  }

  filteredAppointments.forEach((appointment) => {
    const service = services[appointment.service];
    const item = document.createElement("article");
    item.className = "appointment-item";
    item.innerHTML = `
      <div>
        <p class="appointment-title">${appointment.time} - ${appointment.clientName}</p>
        <p class="appointment-meta">${appointment.service} • ${service.duration} min • ${appointment.clientPhone}</p>
        <p class="appointment-meta">${dateFormatter.format(new Date(`${appointment.date}T00:00:00`))}</p>
        ${appointment.notes ? `<p class="appointment-note">${appointment.notes}</p>` : ""}
      </div>
      <div class="appointment-side">
        <span class="status-badge status-${appointment.status}">${statusLabels[appointment.status]}</span>
        <strong class="appointment-price">${moneyFormatter.format(service.price)}</strong>
        <div class="quick-status" aria-label="Alterar status de ${appointment.clientName}">
          <button class="status-button ${appointment.status === "confirmed" ? "active" : ""}" type="button" data-action="status" data-status="confirmed" data-id="${appointment.id}">Confirmar</button>
          <button class="status-button ${appointment.status === "completed" ? "active" : ""}" type="button" data-action="status" data-status="completed" data-id="${appointment.id}">Concluir</button>
          <button class="status-button ${appointment.status === "canceled" ? "active" : ""}" type="button" data-action="status" data-status="canceled" data-id="${appointment.id}">Cancelar</button>
        </div>
        <div class="appointment-actions">
          <button class="icon-button" type="button" data-action="edit" data-id="${appointment.id}" aria-label="Editar ${appointment.clientName}" title="Editar">
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M12 20h9" stroke-width="2" stroke-linecap="round" />
              <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5Z" stroke-width="2" stroke-linejoin="round" />
            </svg>
          </button>
          <button class="icon-button danger" type="button" data-action="delete" data-id="${appointment.id}" aria-label="Excluir ${appointment.clientName}" title="Excluir">
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M3 6h18" stroke-width="2" stroke-linecap="round" />
              <path d="M8 6V4h8v2" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
              <path d="M19 6l-1 14H6L5 6" stroke-width="2" stroke-linejoin="round" />
              <path d="M10 11v5M14 11v5" stroke-width="2" stroke-linecap="round" />
            </svg>
          </button>
        </div>
      </div>
    `;

    appointmentList.appendChild(item);
  });
}

function renderApp() {
  updateSummary();
  renderServices();
  renderScheduleBoard();
  renderAppointments();
}

form.addEventListener("submit", (event) => {
  event.preventDefault();

  const appointment = {
    id: editingAppointmentId || crypto.randomUUID(),
    clientName: clientNameInput.value.trim(),
    clientPhone: clientPhoneInput.value.trim(),
    service: serviceInput.value,
    status: statusInput.value,
    date: dateInput.value,
    time: timeInput.value,
    notes: notesInput.value.trim(),
  };

  if (hasScheduleConflict(appointment)) {
    formMessage.textContent = "Este horario ja esta ocupado nesta data.";
    formMessage.classList.remove("success");
    return;
  }

  if (editingAppointmentId) {
    appointments = appointments.map((currentAppointment) =>
      currentAppointment.id === editingAppointmentId ? appointment : currentAppointment
    );
  } else {
    appointments.push(appointment);
  }

  saveAppointments();
  dateFilter.value = appointment.date;
  renderApp();
  resetForm();
  clientNameInput.focus();
});

appointmentList.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");

  if (!button) {
    return;
  }

  const appointmentId = button.dataset.id;
  const action = button.dataset.action;
  const appointment = appointments.find((currentAppointment) => currentAppointment.id === appointmentId);

  if (!appointment) {
    return;
  }

  if (action === "status") {
    appointments = appointments.map((currentAppointment) =>
      currentAppointment.id === appointmentId
        ? { ...currentAppointment, status: button.dataset.status }
        : currentAppointment
    );
    saveAppointments();
    renderApp();
    return;
  }

  if (action === "delete") {
    appointments = appointments.filter((currentAppointment) => currentAppointment.id !== appointmentId);
    saveAppointments();
    renderApp();

    if (editingAppointmentId === appointmentId) {
      resetForm();
    }

    return;
  }

  editingAppointmentId = appointmentId;
  clientNameInput.value = appointment.clientName;
  clientPhoneInput.value = appointment.clientPhone;
  serviceInput.value = appointment.service;
  statusInput.value = appointment.status;
  dateInput.value = appointment.date;
  timeInput.value = appointment.time;
  notesInput.value = appointment.notes;
  formTitle.textContent = "Editar agendamento";
  submitButton.textContent = "Salvar alteracao";
  cancelEditButton.classList.remove("hidden");
  clientNameInput.focus();
});

cancelEditButton.addEventListener("click", () => {
  resetForm();
  clientNameInput.focus();
});

searchFilter.addEventListener("input", renderAppointments);
dateFilter.addEventListener("change", () => {
  dateInput.value = dateFilter.value || new Date().toISOString().slice(0, 10);
  renderApp();
});
statusFilter.addEventListener("change", renderAppointments);

clearButton.addEventListener("click", () => {
  appointments = [];
  saveAppointments();
  resetForm();
  renderApp();
});

resetForm();
renderApp();
