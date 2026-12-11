import { Atom, Telescope, ScanEye, ToyBrick, Trees, RobotArm } from "lucide-react";

export const CATEGORY_THEMES = {
    fisica: {
        label: "FÍSICA",
        color: "#0868B7",
        badgeBg: "#EBF4FA",
        badgeColor: "#0868B7",
        Icon: Atom,
    },
    astronomia: {
        label: "ASTRONOMÍA",
        color: "#5CB85C",
        badgeBg: "#EDF8EA",
        badgeColor: "#4A9E2F",
        Icon: Telescope,
    },
    optica: {
        label: "ÓPTICA",
        color: "#EB4D5C",
        badgeBg: "#FDEBEC",
        badgeColor: "#D93847",
        Icon: ScanEye,
    },
    infantil: {
        label: "INFANTIL",
        color: "#F5A623",
        badgeBg: "#FEF7E6",
        badgeColor: "#C7840B",
        Icon: ToyBrick,
    },
    ambiente: {
        label: "AMBIENTE",
        color: "#1B937D",
        badgeBg: "#E6F5F2",
        badgeColor: "#157F6C",
        Icon: Trees,
    },
    tecnologia: {
        label: "TECNOLOGÍA",
        color: "#7055C4",
        badgeBg: "#F1EDFA",
        badgeColor: "#5E44B5",
        Icon: RobotArm,
    },
};

export type CategoryKey = keyof typeof CATEGORY_THEMES;
