import PrivacyNoticePage from "@/pages/public/PrivacyNoticePage";
import { lazy, Suspense } from "react";
import { AdminLoadingPage } from "@/components/admin/AdminSkeleton";
import { Navigate, Routes, Route } from "react-router-dom";
import HomePage from "@/pages/public/HomePage";
import ExperiencesPage from "@/pages/public/ExperiencesPage";
import EventsPage from "@/pages/public/EventsPage";
import EventDetailPage from "@/pages/public/EventDetailPage";
import PublicReservationsPage from "@/pages/public/PublicReservationsPage";
import PublicHelpPage from "@/pages/public/PublicHelpPage";
import LoginPage from "@/pages/public/LoginPage";
import NotFoundPage from "@/pages/NotFoundPage.tsx";
import AppLayout from "@/layouts/AppLayout.tsx";
import PublicLayout from "@/layouts/PublicLayout.tsx";
import AccountLayout from "@/layouts/AccountLayout.tsx";
import BoxOfficePage from "@/pages/app/BoxOfficePage.tsx";
import AdminReservations from "@/pages/app/reservations/AdminReservations.tsx";
import AdminReservationDetail from "@/pages/app/reservations/AdminReservationDetailPage.tsx";
import AdminReservationForms from "@/pages/app/reservations/AdminReservationForms.tsx";
import AdminReservationSchedule from "@/pages/app/reservations/AdminReservationSchedule.tsx";
import EventsAdminPage from "@/pages/app/EventsAdminPage.tsx";
import TicketsAdminPage from "@/pages/app/TicketsAdminPage.tsx";
import { NewTicketRoute } from "@/pages/app/NewTicketPage.tsx";
import EventParticipantsPage from "@/pages/app/EventParticipantsPage.tsx";
import EventFormEditorPage from "@/pages/app/EventFormEditorPage";
import MyReservationsPage from "@/pages/account/MyReservationsPage.tsx";
import AccountReservationDetailPage from "@/pages/account/AccountReservationDetailPage.tsx";
import NewReservationPage from "@/pages/account/NewReservationPage.tsx";
import MyProfilePage from "@/pages/account/MyProfilePage.tsx";
import Register from "@/pages/auth/Register.tsx";
import Verify from "@/pages/auth/Verify.tsx";
import Dashboard from "@/pages/Dashboard";
import SalesHistory from "@/pages/SalesHistory";
import HistoryIncome from "@/pages/HistoryIncome";
import Checkout from "@/pages/Checkout";
import NewSale from "@/pages/NewSale";
import SaleComplete from "@/pages/SaleComplete";
import ReservationFee from "@/pages/ReservationFee";
import CashClosing from "@/pages/CashClosing";
import StartShift from "@/pages/OpenShift";
import PrivateRoute from "@/components/PrivateRoute";

import ExperiencesAdministrationPage from "@/pages/app/ExperiencesAdministrationPage";
import EditExperience from "@/forms/experiences/EditExperience";
import AdminDashboard from "@/pages/app/AdminDashboard";
import UserAdminPage from "@/pages/app/UserAdminPage";
import ForgotPasswordPage from "@/pages/auth/ForgotPasswordPage";
import ResetPasswordPage from "@/pages/auth/ResetPasswordPage";

import {
    GuideLayout,
    ScholarshipPublicLayout,
} from "@/components/scholarships/ScholarshipUI";
import CallsPage from "@/pages/scholarships/CallsPage";
import CallDetailsPage from "@/pages/scholarships/CallDetailsPage";
import ApplicationPage from "@/pages/scholarships/ApplicationPage";
import ApplicationStatusPage, {
    MyApplicationsPage,
} from "@/pages/scholarships/ApplicationStatusPage";
import ExamsPage from "@/pages/scholarships/ExamsPage";
import MyHoursPage from "@/pages/scholarships/MyHoursPage";
import ScholarshipAdminLayout from "@/pages/app/scholarships/ScholarshipAdminLayout";
import CallsAdminPage from "@/pages/app/scholarships/CallsAdminPage";
import CallEditorPage from "@/pages/app/scholarships/CallEditorPage";
import FormsAdminPage from "@/pages/app/scholarships/FormsAdminPage";
import CatalogsPage from "@/pages/app/scholarships/CatalogsPage";
import ApplicationsAdminPage from "@/pages/app/scholarships/ApplicationsAdminPage";
import EvaluationAdminPage from "@/pages/app/scholarships/EvaluationAdminPage";
import HoursAdminPage from "@/pages/app/scholarships/HoursAdminPage";
import GuideShift from "@/pages/GuideShift";
import Aforo from "@/pages/Aforo";
import AccessValidation from "@/pages/AccessValidation";

const ContentsPage = lazy(() => import("@/pages/app/ContentsPage"));
const ReportsPage = lazy(() => import("@/pages/app/ReportsPage"));
const SystemSettingsPage = lazy(() => import("@/pages/app/SystemSettingsPage"));
const NewExperience = lazy(() => import("@/forms/experiences/NewExperience"));
const UserForm = lazy(() => import("@/forms/users/UserForm"));

export default function AppRouter() {
    return (
        <Routes>
            {/* Públicas */}
            <Route element={<PublicLayout />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/experiencias" element={<ExperiencesPage />} />
                <Route path="/eventos" element={<EventsPage />} />
                <Route path="/eventos/:id" element={<EventDetailPage />} />
                <Route path="/reservaciones" element={<PublicReservationsPage />} />
                <Route path="/ayuda" element={<PublicHelpPage />} />
                <Route path="/aviso-de-privacidad" element={<PrivacyNoticePage />} />
            </Route>
            <Route path="/login" element={<LoginPage />} />
            <Route
                path="/recuperar-contrasena"
                element={<ForgotPasswordPage />}
            />
            <Route
                path="/recuperar-contrasena/restablecer"
                element={<ResetPasswordPage />}
            />
            <Route path="/register" element={<Register />} />
            <Route path="/register/verify-account" element={<Verify />} />
            <Route path="/validar-ticket" element={<AccessValidation />} />

            {/* Becas públicas */}
            <Route element={<ScholarshipPublicLayout />}>
                <Route path="/becas" element={<CallsPage />} />
                <Route path="/becas/:callId" element={<CallDetailsPage />} />

                <Route element={<PrivateRoute />}>
                    <Route
                        path="/cuenta/becas"
                        element={<MyApplicationsPage />}
                    />
                    <Route
                        path="/cuenta/becas/:applicationId"
                        element={<ApplicationStatusPage />}
                    />
                    <Route
                        path="/cuenta/becas/:applicationId/editar"
                        element={<ApplicationPage />}
                    />
                    <Route
                        path="/cuenta/becas/:applicationId/examenes"
                        element={<ExamsPage />}
                    />
                </Route>
            </Route>

            <Route element={<PrivateRoute />}>
                <Route element={<GuideLayout />}>
                    <Route
                        path="/cuenta/becas/horas"
                        element={<MyHoursPage />}
                    />
                </Route>
            </Route>

            <Route element={<PrivateRoute allowedRoles={["ADMIN", "GUIDE"]} />}>
                <Route path="/guide" element={<AppLayout />}>
                    <Route index element={<Navigate to="guideshift" replace />} />
                    <Route path="guideshift" element={<GuideShift />} />
                    <Route path="validar-acceso" element={<AccessValidation />} />
                    <Route path="aforo" element={<Aforo />} />
                    <Route path="history-income" element={<HistoryIncome />} />
                </Route>
            </Route>

            {/* Administración: ADMIN y SCHOLARSHIP_MANAGER */}
            <Route
                element={
                    <PrivateRoute
                        allowedRoles={["ADMIN", "GUIDE", "SCHOLARSHIP_MANAGER", "CONTROL"]}
                    />
                }
            >
                <Route path="/app" element={<AppLayout />}>
                    {/* Módulos exclusivos de ADMIN */}
                    <Route element={<PrivateRoute allowedRoles={["ADMIN"]} />}>
                        <Route index element={<AdminDashboard />} />
                        <Route
                            path="experiences"
                            element={<ExperiencesAdministrationPage />}
                        />
                        <Route
                            path="experiences/new"
                            element={
                                <Suspense fallback={<AdminLoadingPage title="Nueva experiencia" variant="form" />}>
                                    <NewExperience />
                                </Suspense>
                            }
                        />
                        <Route
                            path="experiences/:id/edit"
                            element={<EditExperience />}
                        />
                        <Route path="tickets" element={<TicketsAdminPage />}>
                            <Route path="newticket" element={<NewTicketRoute />} />
                            <Route path=":tariffId/edit" element={<NewTicketRoute />} />
                        </Route>
                        <Route path="users" element={<UserAdminPage />} />
                        <Route
                            path="contenidos/:sectionId?"
                            element={
                                <Suspense fallback={<AdminLoadingPage title="Contenidos" variant="cards" />}>
                                    <ContentsPage />
                                </Suspense>
                            }
                        />
                        <Route
                            path="reportes/:reportId?"
                            element={
                                <Suspense fallback={<AdminLoadingPage title="Reportes" variant="cards" />}>
                                    <ReportsPage />
                                </Suspense>
                            }
                        />
                        <Route
                            path="configuracion"
                            element={
                                <Suspense fallback={<AdminLoadingPage title="Configuración" variant="cards" />}>
                                    <SystemSettingsPage />
                                </Suspense>
                            }
                        />
                        <Route
                            path="users/new"
                            element={
                                <Suspense fallback={<AdminLoadingPage title="Nuevo usuario" variant="form" />}>
                                    <UserForm mode="create" />
                                </Suspense>
                            }
                        />
                        <Route
                            path="users/:id/edit"
                            element={
                                <Suspense fallback={<AdminLoadingPage title="Editar usuario" variant="form" />}>
                                    <UserForm mode="edit" />
                                </Suspense>
                            }
                        />
                        <Route
                            path="reservaciones"
                            element={<AdminReservations />}
                        />
                        <Route
                            path="reservaciones/agenda"
                            element={<AdminReservationSchedule />}
                        />
                        <Route
                            path="reservaciones/:id"
                            element={<AdminReservationDetail />}
                        />
                        <Route
                            path="reservaciones/formularios/:formId?"
                            element={<AdminReservationForms />}
                        />

                    </Route>
                    {/* Eventos: ADMIN y CONTROL */}
                    <Route element={<PrivateRoute allowedRoles={["ADMIN", "CONTROL"]} />}>
                        <Route path="eventos" element={<EventsAdminPage />} />
                        <Route path="eventos/:id/inscritos" element={<EventParticipantsPage />} />
                        <Route path="eventos/:id/formulario" element={<EventFormEditorPage />} />
                    </Route>

                    {/* Becas admin: ADMIN y SCHOLARSHIP_MANAGER */}
                    <Route
                        path="becas"
                        element={<ScholarshipAdminLayout />}
                    >
                        <Route index element={<CallsAdminPage />} />
                        <Route path="nueva" element={<CallEditorPage />} />
                        <Route path="catalogos" element={<CatalogsPage />} />
                        <Route
                            path="formularios"
                            element={<FormsAdminPage />}
                        />
                        <Route
                            path="formularios/:formId"
                            element={<FormsAdminPage />}
                        />
                        <Route
                            path=":callId/editar"
                            element={<CallEditorPage />}
                        />
                        <Route
                            path=":callId/postulaciones"
                            element={<ApplicationsAdminPage />}
                        />

                        {/* Evaluación y horas: solo ADMIN */}
                        <Route element={<PrivateRoute requiredRole="ADMIN" />}>
                            <Route
                                path=":callId/evaluacion"
                                element={<EvaluationAdminPage />}
                            />
                            <Route
                                path=":callId/horas"
                                element={<HoursAdminPage />}
                            />
                        </Route>
                    </Route>
                </Route>
            </Route>

            {/* Taquilla: ADMIN y CASHIER */}
            <Route element={<PrivateRoute allowedRoles={["ADMIN", "CASHIER"]} />}>
                <Route path="/taquilla" element={<BoxOfficePage />}>
                    <Route index element={<Dashboard />} />
                    <Route path="dashboard" element={<Dashboard />} />
                    <Route path="inicio-turno" element={<StartShift />} />
                    <Route path="newsale" element={<NewSale />} />
                    <Route path="historial" element={<SalesHistory />} />
                    <Route path="checkout" element={<Checkout />} />
                    <Route path="corte" element={<CashClosing />} />
                    <Route
                        path="reservationFee"
                        element={<ReservationFee />}
                    />
                    <Route
                        path="saleComplete"
                        element={<SaleComplete />}
                    />
                </Route>
            </Route>


            {/* Autenticados: cualquier rol */}
            <Route element={<PrivateRoute />}>
                <Route path="/cuenta" element={<AccountLayout />}>
                    <Route
                        path="perfil"
                        element={<MyProfilePage />}
                    />
                    <Route
                        path="reservaciones"
                        element={<MyReservationsPage />}
                    />
                    <Route
                        path="reservaciones/:id"
                        element={<AccountReservationDetailPage />}
                    />
                    <Route
                        path="nueva-reservacion"
                        element={<NewReservationPage />}
                    />
                </Route>
            </Route>

            <Route path="*" element={<NotFoundPage />} />
        </Routes>
    );
}
