import { createBrowserRouter } from "react-router";
import AuthLayout from "@/components/layout/AuthLayout";
import AppLayout from "@/components/layout/AppLayout";
import RootLayout from "@/components/layout/RootLayout";
import WorkspaceLayout from "@/components/layout/WorkspaceLayout";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import PublicOnlyRoute from "@/components/auth/PublicOnlyRoute";
import Home from "@/pages/Home/Home";
import Login from "@/pages/Auth/Login";
import Signup from "@/pages/Auth/Signup";
import VerifyEmail from "@/pages/Auth/VerifyEmail";
import ForgotPassword from "@/pages/Auth/ForgotPassword";
import ResetPassword from "@/pages/Auth/ResetPassword";
import AcceptInvitation from "@/pages/Invitations/AcceptInvitation";
import Dashboard from "@/pages/App/Dashboard";
import Workspaces from "@/pages/App/Workspaces";
import WorkspaceOverview from "@/pages/App/WorkspaceOverview";
import Members from "@/pages/App/Members";
import Projects from "@/pages/App/Projects";
import Boards from "@/pages/App/Boards";
import BoardDetail from "@/pages/App/BoardDetail";
import Settings from "@/pages/App/Settings";
import NotFound from "@/pages/NotFound";

const router = createBrowserRouter([
  {
    Component: RootLayout,
    children: [
      {
        path: "/",
        Component: Home,
      },
    ],
  },
  {
    Component: AuthLayout,
    children: [
      {
        path: "/invitations/accept",
        Component: AcceptInvitation,
      },
    ],
  },
  {
    Component: PublicOnlyRoute,
    children: [
      {
        Component: AuthLayout,
        children: [
          {
            path: "/login",
            Component: Login,
          },
          {
            path: "/signup",
            Component: Signup,
          },
          {
            path: "/verify-email",
            Component: VerifyEmail,
          },
          {
            path: "/forgot-password",
            Component: ForgotPassword,
          },
          {
            path: "/reset-password",
            Component: ResetPassword,
          },
        ],
      },
    ],
  },
  {
    Component: ProtectedRoute,
    children: [
      {
        Component: AppLayout,
        children: [
          {
            path: "/app",
            Component: Dashboard,
          },
          {
            path: "/app/workspaces",
            Component: Workspaces,
          },
          {
            path: "/app/workspaces/:workspaceId",
            Component: WorkspaceLayout,
            children: [
              {
                index: true,
                Component: WorkspaceOverview,
              },
              {
                path: "members",
                Component: Members,
              },
              {
                path: "projects",
                Component: Projects,
              },
              {
                path: "boards",
                Component: Boards,
              },
              {
                path: "boards/:boardId",
                Component: BoardDetail,
              },
            ],
          },
          {
            path: "/app/settings",
            Component: Settings,
          },
          {
            path: "/app/settings/profile",
            Component: Settings,
          },
        ],
      },
    ],
  },
  {
    path: "*",
    Component: NotFound,
  },
]);

export default router;
