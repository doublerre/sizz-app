import { SkeletonBlock } from "@/components/admin/AdminSkeleton";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import { useEffect, useMemo, useState, type PointerEvent } from "react";
import {
  BookOpen,
  Check,
  ChevronDown,
  GripVertical,
  LayoutGrid,
  List,
  MoreHorizontal,
  PencilLine,
  Plus,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import { useToast } from "@/context/useToast";
import { apiMessage } from "@/hooks/useApiResource";
import { useNavigate } from "react-router-dom";
import { CATEGORY_THEMES } from "@/data/experience-themes";
import {
  AUDIENCES,
  EXPERIENCE_ROUTES,
  type AdminExperience,
  type ExperienceStatus,
} from "@/forms/experiences/experience.data";
import { experiencesService } from "../../services/experiences.service";
import "./ExperiencesAdministrationPage.css";

/* ───────────── Tipos y utilidades ───────────── */

type ViewMode = "grid" | "list";

const STATUS_META: Record<ExperienceStatus, { label: string; className: string }> = {
  publicada: { label: "Publicada", className: "adm-status--published" },
  borrador: { label: "Borrador", className: "adm-status--draft" },
  revision: { label: "Requiere revisión", className: "adm-status--review" },
  desactivada: { label: "Desactivada", className: "adm-status--disabled" },
};

const normalize = (s: string) =>
    s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

const toTitleCase = (s: string) => s.charAt(0) + s.slice(1).toLowerCase();

/* ───────────── Subcomponentes ───────────── */

interface FilterSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  ariaLabel: string;
}

function FilterSelect({ value, onChange, options, ariaLabel }: FilterSelectProps) {
  return (
      <div className="adm-select">
        <select
            className="adm-select__control"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            aria-label={ariaLabel}
        >
          {options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
          ))}
        </select>
        <ChevronDown size={16} className="adm-select__chevron" aria-hidden="true" />
      </div>
  );
}

interface AdminExperienceCardProps {
  experience: AdminExperience;
  menuOpen: boolean;
  onToggleMenu: () => void;
  onEdit?: (experience: AdminExperience) => void;
  onToggleStatus?: (experience: AdminExperience) => void;
  onDelete?: (experience: AdminExperience) => void;
  orderDisabled: boolean;
  dropTarget: boolean;
  onDragTarget: (id: string | null) => void;
  onMove: (targetId: string) => void;
  onMoveByKey: (direction: number) => void;
}

function AdminExperienceCard({
                               experience,
                               menuOpen,
                               onToggleMenu,
                               onEdit,
                               onToggleStatus,
                               onDelete,
                               orderDisabled,
                               dropTarget,
                               onDragTarget,
                               onMove,
                               onMoveByKey,
                             }: AdminExperienceCardProps) {
  const theme = CATEGORY_THEMES[experience.topic] || CATEGORY_THEMES.fisica;
  const Icon = theme.Icon;
  const status = STATUS_META[experience.status] || STATUS_META.borrador;

  const id = String(experience.id);

  function targetAt(event: PointerEvent<HTMLButtonElement>) {
    return document.elementFromPoint(event.clientX, event.clientY)
      ?.closest<HTMLElement>("[data-experience-card]")?.dataset.experienceCard;
  }

  return (
      <article data-experience-card={id}
          className={`adm-card${menuOpen ? " adm-card--menu-open" : ""}${dropTarget ? " adm-card--drop-target" : ""}`}>
        <div className="adm-card__banner" style={{ backgroundColor: theme.color }}>
          <button
              type="button"
              className="adm-card__grip"
              aria-label={`Reordenar ${experience.name}`}
              aria-keyshortcuts="ArrowUp ArrowDown"
              title="Arrastra para reordenar o usa las flechas arriba y abajo"
              aria-disabled={orderDisabled}
              onPointerDown={(event) => {
                if (orderDisabled || !event.isPrimary || event.button !== 0) return;
                event.preventDefault();
                event.currentTarget.focus({ preventScroll: true });
                event.currentTarget.setPointerCapture(event.pointerId);
              }}
              onPointerMove={(event) => {
                if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
                const target = targetAt(event);
                onDragTarget(target && target !== id ? target : null);
              }}
              onPointerUp={(event) => {
                if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
                const target = targetAt(event);
                onDragTarget(null);
                if (target && target !== id) onMove(target);
              }}
              onLostPointerCapture={() => onDragTarget(null)}
              onKeyDown={(event) => {
                if (orderDisabled || (event.key !== "ArrowUp" && event.key !== "ArrowDown")) return;
                event.preventDefault();
                onMoveByKey(event.key === "ArrowUp" ? -1 : 1);
              }}
          >
            <GripVertical size={17} aria-hidden="true" />
          </button>
          <span className="adm-card__tag" style={{ color: theme.badgeColor }}>
          {theme.label}
        </span>
          <div className="adm-card__icon">
            <Icon size={22} />
          </div>
        </div>

        <div className="adm-card__body">
          <h3 className="adm-card__title">{experience.name}</h3>
          <p className="adm-card__audience">{experience.audiences.join(" · ")}</p>

          <ul className="adm-card__meta">
            <li>
              <span className="adm-dot adm-dot--blue" />
              {experience.durationMinutes} min
            </li>
            <li>
              <span className="adm-dot adm-dot--green" />
              {experience.capacity} personas
            </li>
          </ul>
        </div>

        <div className="adm-card__footer">
          <span className={`adm-status ${status.className}`}>{status.label}</span>

          <div className="adm-card__actions">
            <button type="button" className="adm-card__edit" onClick={() => onEdit?.(experience)}>
              Editar
            </button>

            <div className="adm-more">
              <button
                  type="button"
                  className="adm-more__btn"
                  aria-label={`Más opciones de ${experience.name}`}
                  aria-haspopup="menu"
                  aria-expanded={menuOpen}
                  onClick={onToggleMenu}
              >
                <MoreHorizontal size={18} />
              </button>
              {menuOpen && (
                  <ul className="adm-more__menu" role="menu">
                    <li role="menuitem" className="adm-more__item" onClick={() => onEdit?.(experience)}>
                      Ver detalle / Editar
                    </li>
                    <li
                        role="menuitem"
                        className="adm-more__item"
                        onClick={() => onToggleStatus?.(experience)}
                    >
                      {experience.status === "publicada" ? "Pasar a borrador" : "Publicar"}
                    </li>
                    <li
                        role="menuitem"
                        className="adm-more__item adm-more__item--danger"
                        onClick={() => onDelete?.(experience)}
                    >
                      Desactivar
                    </li>
                  </ul>
              )}
            </div>
          </div>
        </div>
      </article>
  );
}

/* ───────────── Página Principal ───────────── */

function ExperiencesAdministrationPage() {
  const navigate = useNavigate();
  const toast = useToast();

  const [experiences, setExperiences] = useState<AdminExperience[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [orderSaving, setOrderSaving] = useState(false);
  const [dropTarget, setDropTarget] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [audience, setAudience] = useState("all");
  const [status, setStatus] = useState("all");
  const [view, setView] = useState<ViewMode>("grid");
  const [openMenuId, setOpenMenuId] = useState<string | number | null>(null);

  const loadExperiences = () => {
    setLoading(true);
    setError(null);
    setLoadAttempt((attempt) => attempt + 1);
  };

  useEffect(() => {
    let active = true;
    experiencesService.getActivities()
      .then((data) => { if (active) setExperiences(data); })
      .catch((err: unknown) => {
        if (active) {
          console.error("Error al cargar actividades:", err);
          setError("No se pudieron cargar las experiencias. Por favor, verifica tu conexión e intenta de nuevo.");
        }
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [loadAttempt]);

  // Cierra el menú "⋯" al hacer clic fuera
  useEffect(() => {
    if (openMenuId === null) return;
    const close = (e: MouseEvent) => {
      if (!(e.target as HTMLElement).closest(".adm-more")) setOpenMenuId(null);
    };
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, [openMenuId]);

  const handleToggleStatus = async (exp: AdminExperience) => {
    setOpenMenuId(null);
    const newStatus: ExperienceStatus = exp.status === "publicada" ? "borrador" : "publicada";
    try {
      const updated = await experiencesService.updateActivityStatus(String(exp.id), newStatus);
      setExperiences((prev) => prev.map((item) => (item.id === exp.id ? updated : item)));
    } catch (err) {
      console.error("Error al cambiar estado:", err);
      alert("No se pudo actualizar el estado de la experiencia.");
    }
  };

  const handleDelete = async (exp: AdminExperience) => {
    setOpenMenuId(null);
    const confirmed = window.confirm(`¿Estás seguro de que deseas desactivar la experiencia "${exp.name}"?`);
    if (!confirmed) return;

    try {
      await experiencesService.deleteActivity(String(exp.id));
      setExperiences((prev) => prev.filter((item) => item.id !== exp.id));
    } catch (err) {
      console.error("Error al eliminar experiencia:", err);
      alert("No se pudo desactivar la experiencia.");
    }
  };

  const stats = useMemo(() => {
    const total = experiences.length;
    const count = (s: ExperienceStatus) => experiences.filter((e) => e.status === s).length;
    const published = count("publicada");
    return {
      total,
      published,
      publishedPct: total ? Math.round((published / total) * 100) : 0,
      draft: count("borrador"),
      review: count("revision"),
    };
  }, [experiences]);

  const filtered = useMemo(() => {
    const q = normalize(search.trim());
    return experiences.filter((e) => {
      const topicLabel = CATEGORY_THEMES[e.topic]?.label || "";
      if (q && !normalize(`${e.name} ${topicLabel}`).includes(q)) return false;
      if (category !== "all" && e.topic !== category) return false;
      if (audience !== "all" && !e.audiences.includes(audience)) return false;
      if (status !== "all" && e.status !== status) return false;
      return true;
    });
  }, [experiences, search, category, audience, status]);

  async function moveExperience(id: string, targetId: string) {
    if (orderSaving || id === targetId) return;
    const ids = experiences.map((experience) => String(experience.id));
    const from = ids.indexOf(id);
    const to = ids.indexOf(targetId);
    if (from < 0 || to < 0) return;

    ids.splice(from, 1);
    ids.splice(to, 0, id);
    setOrderSaving(true);
    try {
      await experiencesService.reorderActivities(ids);
      const positions = new Map(ids.map((activityId, index) => [activityId, index + 1]));
      setExperiences((current) => current
        .map((experience) => ({ ...experience, order: positions.get(String(experience.id)) ?? experience.order }))
        .sort((first, second) => (first.order ?? 0) - (second.order ?? 0)));
      toast.success("Orden de experiencias actualizado.");
    } catch (failure) {
      toast.error(apiMessage(failure));
    } finally {
      setOrderSaving(false);
    }
  }

  const hasFilters = search !== "" || category !== "all" || audience !== "all" || status !== "all";

  const clearFilters = () => {
    setSearch("");
    setCategory("all");
    setAudience("all");
    setStatus("all");
  };

  const categoryOptions = [
    { value: "all", label: "Todas las categorías" },
    ...Object.entries(CATEGORY_THEMES).map(([key, t]) => ({ value: key, label: toTitleCase(t.label) })),
  ];
  const audienceOptions = [
    { value: "all", label: "Todos los públicos" },
    ...AUDIENCES.map((a) => ({ value: a, label: a })),
  ];
  const statusOptions = [
    { value: "all", label: "Todos los estados" },
    { value: "publicada", label: "Publicada" },
    { value: "borrador", label: "Borrador" },
    { value: "revision", label: "Requiere revisión" },
  ];

  return (
      <div className="adm-page">
        <AdminPageHeader>
          <div className="adm-head__text">
            <h1 className="admin-page-title">Experiencias</h1>
            <p className="admin-page-subtitle">
              Catálogo central para taquilla, reservaciones y portal público.
            </p>
          </div>

          <button
              type="button"
              className="admin-page-action adm-btn-primary"
              onClick={() => navigate(EXPERIENCE_ROUTES.new)}
          >
            <Plus size={16} strokeWidth={2.6} />
            Nueva experiencia
          </button>
        </AdminPageHeader>

        <div className="admin-page-body adm-content">
            {loading && <span className="admin-loading-status" role="status">Cargando experiencias…</span>}
          {/* Resumen */}
          <section className="adm-stats" aria-label="Resumen del catálogo">
            {loading
                ? Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} aria-hidden="true" className="adm-stat adm-stat--skeleton">
                        <SkeletonBlock className="adm-skeleton__icon" />
                        <div className="adm-skeleton__stat-text">
                            <SkeletonBlock className="adm-skeleton__label" />
                            <SkeletonBlock className="adm-skeleton__value" />
                        </div>
                    </div>
                ))
                : (
                    <>
                        <div className="adm-stat">
                          <div className="adm-stat__icon adm-stat__icon--blue"><BookOpen size={20} /></div>
                          <div>
                            <span className="adm-stat__label">Catálogo total</span>
                            <div className="adm-stat__value">{stats.total}</div>
                          </div>
                        </div>

                        <div className="adm-stat">
                          <div className="adm-stat__icon adm-stat__icon--green"><Check size={20} /></div>
                          <div>
                            <span className="adm-stat__label">Publicadas</span>
                            <div className="adm-stat__value">
                              {stats.published}
                              <span className="adm-stat__hint adm-stat__hint--green">{stats.publishedPct}%</span>
                            </div>
                          </div>
                        </div>

                        <div className="adm-stat">
                          <div className="adm-stat__icon adm-stat__icon--yellow"><PencilLine size={20} /></div>
                          <div>
                            <span className="adm-stat__label">En borrador</span>
                            <div className="adm-stat__value">{stats.draft}</div>
                          </div>
                        </div>

                        <div className="adm-stat">
                          <div className="adm-stat__icon adm-stat__icon--red"><X size={20} /></div>
                          <div>
                            <span className="adm-stat__label">Requieren revisión</span>
                            <div className="adm-stat__value">
                              {stats.review}
                              <span className="adm-stat__hint">sin horario</span>
                            </div>
                          </div>
                        </div>
                    </>
                )}
          </section>

          {/* Filtros */}
          <section className="adm-filters" aria-label="Filtros">
            <div className="adm-search">
              <Search size={18} color="#64748B" aria-hidden="true" />
              <input
                  type="text"
                  className="adm-search__input"
                  placeholder="Buscar experiencia..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  aria-label="Buscar experiencia"
              />
            </div>

            <FilterSelect value={category} onChange={setCategory} options={categoryOptions} ariaLabel="Filtrar por categoría" />
            <FilterSelect value={audience} onChange={setAudience} options={audienceOptions} ariaLabel="Filtrar por público" />
            <FilterSelect value={status} onChange={setStatus} options={statusOptions} ariaLabel="Filtrar por estado" />

            <div className="adm-toggle" role="group" aria-label="Tipo de vista">
              <button
                  type="button"
                  className={`adm-toggle__btn${view === "grid" ? " adm-toggle__btn--active" : ""}`}
                  onClick={() => setView("grid")}
                  aria-label="Vista de cuadrícula"
                  aria-pressed={view === "grid"}
              >
                <LayoutGrid size={18} />
              </button>
              <button
                  type="button"
                  className={`adm-toggle__btn${view === "list" ? " adm-toggle__btn--active" : ""}`}
                  onClick={() => setView("list")}
                  aria-label="Vista de lista"
                  aria-pressed={view === "list"}
              >
                <List size={18} />
              </button>
            </div>

            <button type="button" className="adm-filters__clear" onClick={clearFilters} disabled={!hasFilters}>
              Limpiar
            </button>
          </section>

          {/* Catálogo */}
          <section aria-labelledby="adm-catalog-title">
            <h2 id="adm-catalog-title" className="adm-catalog__title">Catálogo de experiencias</h2>
            <p className="adm-catalog__count">
              Mostrando {filtered.length} de {experiences.length} experiencias
            </p>

            {loading ? (
                <div className={`adm-grid${view === "list" ? " adm-grid--list" : ""}`}>
                  {Array.from({ length: 6 }).map((_, i) => (
                      <article key={i} aria-hidden="true" className="adm-card adm-card--skeleton">
                        <SkeletonBlock className="adm-skeleton__banner" />
                        <div className="adm-skeleton__card-body">
                          <SkeletonBlock className="adm-skeleton__title" />
                          <SkeletonBlock className="adm-skeleton__audience" />
                          <div className="adm-skeleton__meta-row">
                            <SkeletonBlock className="adm-skeleton__meta-item" />
                            <SkeletonBlock className="adm-skeleton__meta-item" />
                            <SkeletonBlock className="adm-skeleton__meta-item" />
                          </div>
                        </div>
                        <div className="adm-skeleton__card-footer">
                          <SkeletonBlock className="adm-skeleton__status" />
                          <div className="adm-skeleton__actions">
                            <SkeletonBlock className="adm-skeleton__action-btn" />
                          </div>
                        </div>
                      </article>
                  ))}
                </div>
            ) : error ? (
                <div style={{ textAlign: "center", padding: "3rem", color: "#DC2626" }}>
                  <p>{error}</p>
                  <button
                      type="button"
                      className="adm-btn-primary"
                      style={{ marginTop: "1rem", display: "inline-flex" }}
                      onClick={loadExperiences}
                  >
                    <RefreshCw size={16} /> Reintentar
                  </button>
                </div>
            ) : experiences.length === 0 ? (
                <p className="adm-empty">Aún no hay experiencias. Crea la primera con “Nueva experiencia”.</p>
            ) : filtered.length === 0 ? (
                <p className="adm-empty">Ninguna experiencia coincide con los filtros. Prueba con otros o límpialos.</p>
            ) : (
                <div className={`adm-grid${view === "list" ? " adm-grid--list" : ""}`}>
                  {filtered.map((exp, index) => (
                      <AdminExperienceCard
                          key={exp.id}
                          experience={exp}
                          orderDisabled={orderSaving || filtered.length < 2}
                          dropTarget={dropTarget === String(exp.id)}
                          onDragTarget={setDropTarget}
                          onMove={(targetId) => void moveExperience(String(exp.id), targetId)}
                          onMoveByKey={(direction) => {
                            const target = filtered[index + direction];
                            if (target) void moveExperience(String(exp.id), String(target.id));
                          }}
                          menuOpen={openMenuId === exp.id}
                          onToggleMenu={() => setOpenMenuId((id) => (id === exp.id ? null : exp.id))}
                          onEdit={(e) => navigate(EXPERIENCE_ROUTES.edit(e.id))}
                          onToggleStatus={handleToggleStatus}
                          onDelete={handleDelete}
                      />
                  ))}
                </div>
            )}
          </section>
        </div>
      </div>
  );
}

export default ExperiencesAdministrationPage;
