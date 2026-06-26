/**
 * Registro de rutas del panel (URLs bajo /admin y rutas propias como /parqueaderos/...).
 * El menú lateral sale de GET /api/Menu/sidebar; aquí solo se enlaza path → pantalla.
 */
import { Redirect } from "react-router-dom";
import Dashboard from "views/Dashboard.js";
import UserProfile from "pages/Admin/Usuarios/UserProfile.js";
import TableList from "views/TableList.js";
import Typography from "views/Typography.js";
import Icons from "views/Icons.js";
import Maps from "views/Maps.js";
import Notifications from "views/Notifications.js";
import ConfigurarReporte from "views/ConfigurarReporte.js";
import PropiedadesPage from "pages/Admin/Propiedades/PropiedadesPage.js";
import Usuarios from "pages/Admin/Usuarios/UsuariosLista.js";
import ParqueaderosPage from "pages/Admin/Parqueaderos/ParqueaderosPage.js";
import SorteoPage from "pages/Admin/Parqueaderos/SorteoPage.js";
import SorteoConvocatoriasPage from "pages/Admin/Parqueaderos/SorteoConvocatoriasPage.js";
import SorteoAdminPage from "pages/Admin/Parqueaderos/SorteoAdminPage.js";
import SorteoAdminInscripcionDetallePage from "pages/Admin/Parqueaderos/SorteoAdminInscripcionDetallePage.js";
import UsuariosCrear from "pages/Admin/Usuarios/UsuariosCrear.js";
import NuevaCiudad from "pages/Admin/Propiedades/Ciudad/NuevaCiudad.js";
import NuevaBarrio from "pages/Admin/Propiedades/Barrios/NuevaBarrio.js";
import NuevaConjunto from "pages/Admin/Propiedades/Conjunto/NuevaConjunto.js";
import NuevaApartamento from "pages/Admin/Propiedades/Apartamentos/NuevaApartamento.js";
import ApartamentosCargaMasivaPage from "pages/Admin/Propiedades/Apartamentos/ApartamentosCargaMasivaPage.js";
import NuevaUbicacion from "pages/Admin/Parqueaderos/Ubicacion/NuevaUbicacion.js";
import NuevaTipoCobro from "pages/Admin/Parqueaderos/Pago/NuevaTipoCobro.js";
import NuevaParqueadero from "pages/Admin/Parqueaderos/Parqueadero/NuevaParqueadero.js";
import ParqueaderosCargaMasivaPage from "pages/Admin/Parqueaderos/Parqueadero/ParqueaderosCargaMasivaPage.js";
import MenuTabsPage from "pages/Admin/Permisos/MenuTabsPage.js";
import NuevoMenuPage from "pages/Admin/Permisos/NuevoMenuPage.js";
import PerfilFormPage from "pages/Admin/Permisos/PerfilFormPage.js";
import SinAccesoPage from "pages/Admin/SinAccesoPage.js";
import ResidentesPage from "pages/Residentes/ResidentesPage.js";
import NuevoResidente from "pages/Residentes/NuevoResidente.js";
import CuotasAdministracionPage from "pages/GestionFinanciera/CuotasAdministracionPage.js";
import CarteraVencidaPage from "pages/GestionFinanciera/CarteraVencidaPage.js";
import PagosRecaudosPage from "pages/GestionFinanciera/PagosRecaudosPage.js";
import MultasPage from "pages/GestionFinanciera/MultasPage.js";
import InteresesMoraPage from "pages/GestionFinanciera/InteresesMoraPage.js";
import EstadosCuentaApartamentoPage from "pages/GestionFinanciera/EstadosCuentaApartamentoPage.js";
import ComprobantesPdfPage from "pages/GestionFinanciera/ComprobantesPdfPage.js";
import PasarelaPagosPage from "pages/GestionFinanciera/PasarelaPagosPage.js";

/** Rutas con path más específico primero. */
export const adminRegisteredRoutes = [
  { path: "/parqueaderos/sorteo", component: SorteoPage },
  { path: "/admin/sin-acceso", component: SinAccesoPage },
  { path: "/admin/permisos/nuevo-menu", component: NuevoMenuPage },
  { path: "/admin/permisos/perfil/nuevo", component: PerfilFormPage },
  { path: "/admin/permisos/perfil/editar/:id", component: PerfilFormPage },
  { path: "/admin/permisos", component: MenuTabsPage },
  { path: "/admin/perfiles-menu/nuevo-menu", render: () => <Redirect to="/admin/permisos/nuevo-menu" /> },
  { path: "/admin/perfiles-menu", render: () => <Redirect to="/admin/permisos" /> },
  { path: "/admin/usuarios/nuevo", component: UsuariosCrear },
  { path: "/admin/residentes/nuevo", component: NuevoResidente },
  { path: "/admin/residentes/form", component: NuevoResidente },
  { path: "/admin/residentes", component: ResidentesPage },
  { path: "/admin/propiedades/ciudad/form", component: NuevaCiudad },
  { path: "/admin/propiedades/barrio/form", component: NuevaBarrio },
  { path: "/admin/propiedades/conjunto/form", component: NuevaConjunto },
  { path: "/admin/propiedades/apartamento/form", component: NuevaApartamento },
  { path: "/admin/propiedades/apartamentos/carga-masiva", component: ApartamentosCargaMasivaPage },
  { path: "/admin/conjuntos/ciudad/form", render: () => <Redirect to="/admin/propiedades/ciudad/form" /> },
  { path: "/admin/conjuntos/barrio/form", render: () => <Redirect to="/admin/propiedades/barrio/form" /> },
  { path: "/admin/conjuntos/conjunto/form", render: () => <Redirect to="/admin/propiedades/conjunto/form" /> },
  { path: "/admin/conjuntos/apartamento/form", render: () => <Redirect to="/admin/propiedades/apartamento/form" /> },
  {
    path: "/admin/parqueaderos/sorteo-admin/inscripcion/:idInscripcion",
    component: SorteoAdminInscripcionDetallePage,
  },
  { path: "/admin/parqueaderos/sorteo", component: SorteoConvocatoriasPage },
  { path: "/admin/parqueaderos/sorteo-admin", component: SorteoAdminPage },
  { path: "/admin/parqueaderos/ubicacion/form", component: NuevaUbicacion },
  { path: "/admin/parqueaderos/tipo-cobro/form", component: NuevaTipoCobro },
  { path: "/admin/parqueaderos/parqueadero/form", component: NuevaParqueadero },
  { path: "/admin/parqueaderos/carga-masiva", component: ParqueaderosCargaMasivaPage },
  { path: "/admin/configurar-reporte", component: ConfigurarReporte },
  { path: "/admin/gestion-financiera/cuotas-administracion", component: CuotasAdministracionPage },
  { path: "/admin/gestion-financiera/cartera-vencida", component: CarteraVencidaPage },
  { path: "/admin/gestion-financiera/pagos-recaudos", component: PagosRecaudosPage },
  { path: "/admin/gestion-financiera/multas", component: MultasPage },
  { path: "/admin/gestion-financiera/intereses-mora", component: InteresesMoraPage },
  { path: "/admin/gestion-financiera/estados-cuenta", component: EstadosCuentaApartamentoPage },
  { path: "/admin/gestion-financiera/comprobantes-pdf", component: ComprobantesPdfPage },
  { path: "/admin/gestion-financiera/pasarela-pagos", component: PasarelaPagosPage },
  { path: "/admin/usuarios", component: Usuarios },
  { path: "/admin/propiedades", component: PropiedadesPage },
  { path: "/admin/conjuntos", render: () => <Redirect to="/admin/propiedades" /> },
  { path: "/admin/parqueaderos", component: ParqueaderosPage },
  { path: "/admin/dashboard", component: Dashboard },
  { path: "/admin/user", component: UserProfile },
  { path: "/admin/table", component: TableList },
  { path: "/admin/typography", component: Typography },
  { path: "/admin/icons", component: Icons },
  { path: "/admin/maps", component: Maps },
  { path: "/admin/notifications", component: Notifications },
];

export default adminRegisteredRoutes;
