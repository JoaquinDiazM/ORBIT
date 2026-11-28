import { accountPicker, action, announce, coursePath, createOnlineDialog, field, node, setFormBusy, status } from "../online/ui.js";
import { onlineCourseRole } from "../online/api-client.js";

export function createOwlActions(context) {
  if (context?.profile !== "teacher" || context.offline
    || !context.session.user.courseIds.includes(context.course.id)
    || onlineCourseRole(context.session, context.course.id) !== "teacher") {
    throw new Error("Owl requiere una sesión docente online asignada a este curso.");
  }
  const path = `${coursePath(context.course.id)}/students`;
  return {
    async list() {
      const result = await context.api.request(path);
      if (!Array.isArray(result?.students) || !Array.isArray(result.availableAccounts)
        || result.availableAccounts.some((account) => !account || typeof account.id !== "string" || typeof account.alias !== "string")
        || result.students.some((student) =>
        !student || student.courseId !== context.course.id || typeof student.id !== "string"
        || typeof student.alias !== "string" || !Number.isInteger(student.completedCount)
        || !Number.isInteger(student.totalCount) || typeof student.finished !== "boolean")) {
        throw new Error("La lista de estudiantes no coincide con el curso.");
      }
      return { students: result.students, availableAccounts: result.availableAccounts };
    },
    enroll(accountId) {
      return context.api.request(`${path}/${encodeURIComponent(accountId)}`, { method: "PUT" });
    },
    remove(student, confirmAlias) {
      if (student.courseId !== context.course.id || confirmAlias !== student.alias) {
        throw new Error("Escribe exactamente el alias para confirmar la baja de este curso.");
      }
      return context.api.request(`${path}/${encodeURIComponent(student.id)}`, { method: "DELETE", body: { confirmAlias } });
    },
  };
}

export function mountOwlPanel({ context, documentRef = document, parent }) {
  const operations = createOwlActions(context);
  const view = createOnlineDialog({ documentRef, title: `Owl · ${context.course.title}`, triggerText: "Owl", parent,
    triggerAttributes: { "data-editor-icon": "owl", title: "Owl" },
  });
  const message = status(documentRef);
  const rows = node(documentRef, "div", { className: "online-student-list" });
  const enrollment = node(documentRef, "section", { "aria-label": "Matricular estudiante" });
  const refreshButton = action(documentRef, "Actualizar avance", () => void refresh());
  view.body.append(node(documentRef, "p", { text: "Matricula cuentas creadas por Administración y revisa el avance de este curso." }),
    refreshButton, message, rows, enrollment);
  let destroyed = false;
  let generation = 0;

  function bind(form, operation) {
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (destroyed || form.dataset.busy === "true") return;
      form.dataset.busy = "true";
      setFormBusy(form, true);
      try {
        await operation();
        if (!destroyed) {
          announce(message, "Operación completada.");
          await refresh();
        }
      } catch (error) {
        if (!destroyed) announce(message, error.message, true);
      } finally {
        form.dataset.busy = "false";
        setFormBusy(form, false);
      }
    });
  }
  function studentCard(student) {
    const confirm = field(documentRef, "Escribe el alias para confirmar", { required: true, autocomplete: "off" });
    const remove = node(documentRef, "form", { className: "online-form" }, [
      node(documentRef, "p", { text: `Se eliminará la matrícula y el avance de ${student.alias} en este curso. Su cuenta y sus otros cursos se conservan.` }),
      confirm.label, node(documentRef, "button", { type: "submit", text: "Quitar matrícula y avance", className: "online-danger" }),
    ]);
    bind(remove, () => operations.remove(student, confirm.input.value));
    return node(documentRef, "article", { className: "online-student-card" }, [
      node(documentRef, "h3", { text: student.alias }),
      node(documentRef, "p", { text: `${student.completedCount} de ${student.totalCount} actividades completadas · ${student.finished ? "Finalizado" : "En curso"}` }),
      node(documentRef, "details", {}, [node(documentRef, "summary", { text: "Dar de baja" }), remove]),
    ]);
  }

  async function refresh() {
    const requestGeneration = ++generation;
    refreshButton.disabled = true;
    try {
      const { students, availableAccounts } = await operations.list();
      if (destroyed || requestGeneration !== generation) return;
      rows.replaceChildren(...(students.length ? students.map(studentCard) : [node(documentRef, "p", { text: "No hay estudiantes en este curso." })]));
      if (availableAccounts.length) {
        const picker = accountPicker(documentRef, availableAccounts);
        const form = node(documentRef, "form", { className: "online-form" }, [picker.label,
          node(documentRef, "button", { type: "submit", text: "Matricular estudiante" })]);
        bind(form, () => operations.enroll(picker.select.value));
        enrollment.replaceChildren(form);
      } else enrollment.replaceChildren(node(documentRef, "p", { text: "No hay cuentas disponibles para matricular." }));
    } catch (error) {
      if (!destroyed && requestGeneration === generation) announce(message, error.message, true);
    } finally {
      if (!destroyed && requestGeneration === generation) refreshButton.disabled = false;
    }
  }
  view.trigger.addEventListener("click", () => void refresh());
  return { refresh, destroy() { destroyed = true; generation += 1; view.destroy(); } };
}
