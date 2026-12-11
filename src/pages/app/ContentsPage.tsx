import { useCallback, useState, type FormEvent } from "react";
import { ArrowRight, ChevronDown, CalendarDays, CircleHelp, LayoutTemplate, Telescope } from "lucide-react";
import { Link, NavLink, Navigate, useParams } from "react-router-dom";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AdminSkeleton from "@/components/admin/AdminSkeleton";
import { useToast } from "@/context/useToast";
import { apiMessage, useApiResource } from "@/hooks/useApiResource";
import { portalContentService, type PortalSectionContent } from "@/services/portal-content.service";
import "./AdminModule.css";

const sections = [
  { id: "inicio", label: "Inicio del portal", icon: LayoutTemplate, color: "blue", description: "Banner principal y accesos destacados.", publicPath: "/" },
  { id: "experiencias", label: "Experiencias", icon: Telescope, color: "green", description: "Presentación del catálogo y sus actividades.", publicPath: "/experiencias", adminPath: "/app/experiences" },
  { id: "eventos", label: "Eventos", icon: CalendarDays, color: "purple", description: "Presentación de la cartelera y eventos destacados.", publicPath: "/eventos", adminPath: "/app/eventos" },
  { id: "ayuda", label: "Ayuda", icon: CircleHelp, color: "red", description: "Preguntas frecuentes e información para la visita.", publicPath: "/ayuda" },
] as const;

export default function ContentsPage() {
  const { sectionId } = useParams();
  const selected = sections.find(({ id }) => id === (sectionId ?? "inicio"));
  if (!selected) return <Navigate to="/app/contenidos" replace />;

  return (
    <section className="admin-workspace">
      <AdminPageHeader>
        <div>
          <h1 className="admin-page-title">Contenidos</h1>
          <p className="admin-page-subtitle">Explora las secciones y la presentación del portal público.</p>
        </div>
      </AdminPageHeader>

      <div className="admin-page-body">
        <section className="admin-module-section" aria-labelledby="content-sections">
          <h2 id="content-sections">Secciones del portal</h2>
          <nav className="admin-module-grid" aria-labelledby="content-sections">
            {sections.map(({ id, label, description, icon: Icon, color }) => (
              <NavLink key={id} end className="admin-module-card" to={id === "inicio" ? "/app/contenidos" : `/app/contenidos/${id}`}>
                <span className={`admin-module-icon admin-module-icon--${color}`}><Icon size={20} aria-hidden="true" /></span>
                <h3>{label}</h3>
                <p>{description}</p>
                <span className="admin-module-card-action">Ver sección <ArrowRight size={16} aria-hidden="true" /></span>
              </NavLink>
            ))}
          </nav>
        </section>

        <section className="admin-module-section" aria-labelledby="content-preview">
          <div className="admin-module-toolbar">
            <h2 id="content-preview">Vista previa de {selected.label.toLocaleLowerCase("es-MX")}</h2>
            <Link className="admin-module-link" to={selected.publicPath}>Ver página pública <ArrowRight size={16} aria-hidden="true" /></Link>
          </div>
          <ContentSection key={selected.id} section={selected} />
        </section>
      </div>
    </section>
  );
}

function ContentSection({ section }: { section: (typeof sections)[number] }) {
  const load = useCallback(() => portalContentService.get(section.id), [section.id]);
  const { data, loading, error, reload } = useApiResource(load);
  return (
    <>
      {loading && <AdminSkeleton label="Cargando contenido…" variant="form" count={2} />}
      {error && <div className="admin-module-panel" role="alert">{error} <button type="button" className="admin-module-link" onClick={reload}>Reintentar</button></div>}
      {data && !loading && <ContentEditor section={section} savedContent={data} />}
    </>
  );
}

function ContentEditor({ section, savedContent }: {
  section: (typeof sections)[number];
  savedContent: PortalSectionContent;
}) {
  const [saved, setSaved] = useState(savedContent);
  const [title, setTitle] = useState(savedContent.title);
  const [description, setDescription] = useState(savedContent.description);
  const [questions, setQuestions] = useState(savedContent.questions);
  const [saving, setSaving] = useState(false);
  const toast = useToast();
  const PreviewIcon = section.icon;
  const draft = { title: title.trim(), description: description.trim(), questions };
  const validQuestions = questions?.every(({ question, answer }) => question.trim() && answer.trim()) ?? true;
  const canSave = !saving && draft.title && draft.description && validQuestions
    && (draft.title !== saved.title || draft.description !== saved.description || JSON.stringify(questions) !== JSON.stringify(saved.questions));

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!canSave) return;
    setSaving(true);
    try {
      const updated = await portalContentService.update(section.id, draft);
      setSaved(updated);
      setQuestions(updated.questions);
      setTitle(updated.title);
      setDescription(updated.description);
      toast.success("Se publicó el contenido en el portal.");
    } catch (error) {
      toast.error(apiMessage(error));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="admin-module-content-editor">
      <form className="admin-module-panel admin-module-content-form" onSubmit={save}>
        <h3>Encabezado del portal</h3>
        <label>Título
          <input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={120} required disabled={saving} />
        </label>
        <label>Descripción
          <textarea value={description} onChange={(event) => setDescription(event.target.value)} maxLength={400} rows={4} required disabled={saving} />
        </label>
        {section.id === "ayuda" && (
          <section className="admin-help-editor" aria-labelledby="help-questions-heading">
            <h3 id="help-questions-heading">Preguntas por sección</h3>
            {["Reservaciones", "Boletos y acceso", "Eventos", "Visita al museo"].map((topic, index) => (
              <details key={topic} className="admin-help-topic">
                <summary>{topic} <ChevronDown size={16} aria-hidden="true" /></summary>
                <fieldset disabled={saving} className="admin-help-topic__questions" aria-label={topic}>
                  {questions?.map((item, i) => item.topic === index && (
                    <div className="admin-help-topic__question" key={item.position}>
                      <label>Pregunta {item.position + 1}
                        <input required maxLength={300} value={item.question} onChange={event =>
                          setQuestions(questions.map((entry, j) => i === j ? { ...entry, question: event.target.value } : entry))} />
                      </label>
                      <label>Respuesta
                        <textarea required maxLength={2000} rows={3} value={item.answer} onChange={event =>
                          setQuestions(questions.map((entry, j) => i === j ? { ...entry, answer: event.target.value } : entry))} />
                      </label>
                    </div>
                  ))}
                </fieldset>
              </details>
            ))}
          </section>
        )}
        <button className="admin-module-publish" type="submit" disabled={!canSave}>{saving ? "Publicando…" : "Publicar cambios"}</button>
      </form>

      <div className="admin-module-panel admin-module-preview">
        <div className={`admin-module-preview-banner admin-module-preview-banner--${section.color}`}>
          <div>
            <h3>{title}</h3>
            <p>{description}</p>
          </div>
          <PreviewIcon size={56} aria-hidden="true" />
        </div>
        {"adminPath" in section && <Link className="admin-module-link" to={section.adminPath}>Ir al módulo de {section.label.toLocaleLowerCase("es-MX")}</Link>}
      </div>
    </div>
  );
}
