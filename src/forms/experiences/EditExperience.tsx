import AdminPageHeader from "@/components/admin/AdminPageHeader";
import { AdminLoadingPage } from "@/components/admin/AdminSkeleton";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import ExperienceForm, { type ExperienceFormValues } from "./ExperienceForm.tsx";
import { EXPERIENCE_ROUTES, type AdminExperience } from "./experience.data.ts";
import { experiencesService, toFormValues } from "../../services/experiences.service.ts";

function EditExperience() {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();

    const [experience, setExperience] = useState<AdminExperience | null>(null);
    const [loading, setLoading] = useState(true);
    const [notFound, setNotFound] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!id) {
            setNotFound(true);
            setLoading(false);
            return;
        }

        let ignored = false;

        const fetchExperience = async () => {
            setLoading(true);
            setNotFound(false);
            try {
                const data = await experiencesService.getActivityById(id);
                if (!ignored) {
                    setExperience(data);
                }
            } catch (err: unknown) {
                console.error("Error al consultar la experiencia:", err);
                if (!ignored) {
                    setNotFound(true);
                }
            } finally {
                if (!ignored) {
                    setLoading(false);
                }
            }
        };

        fetchExperience();
        return () => {
            ignored = true;
        };
    }, [id]);

    if (loading) {
        return (
            <AdminLoadingPage title="Editar experiencia" variant="form" />
        );
    }

    if (notFound || !experience) {
        return (
            <div className="admin-workspace">
                <AdminPageHeader>
                    <div>
                        <h1 className="admin-page-title">No encontramos esta experiencia</h1>
                        <p className="admin-page-subtitle">Puede que se haya eliminado o que el enlace sea incorrecto.</p>
                    </div>
                    <Link to={EXPERIENCE_ROUTES.list} className="admin-page-action exf-btn exf-btn--blue">
                        Volver al catálogo
                    </Link>
                </AdminPageHeader>
            </div>
        );
    }

    const handleSubmit = async (values: ExperienceFormValues) => {
        setError(null);
        try {
            await experiencesService.updateActivity(String(experience.id), values);
            navigate(EXPERIENCE_ROUTES.list);
        } catch (err: unknown) {
            console.error("Error al actualizar experiencia:", err);
            setError("No se pudieron guardar los cambios. Intenta nuevamente.");
            throw err;
        }
    };

    return (
        <>
            {error && (
                <div style={{ maxWidth: "800px", margin: "1rem auto 0", padding: "0.75rem 1rem", backgroundColor: "#FEE2E2", color: "#991B1B", borderRadius: "8px" }}>
                    {error}
                </div>
            )}
            <ExperienceForm
                key={experience.id}
                mode="edit"
                initialValues={toFormValues(experience)}
                lastModified={`${experience.updatedAt} · ${experience.updatedBy}`}
                onSubmit={handleSubmit}
                onCancel={() => navigate(EXPERIENCE_ROUTES.list)}
            />
        </>
    );
}

export default EditExperience;