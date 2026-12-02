import Svg, { Circle, Path, Rect } from "react-native-svg";

interface P {
  size?: number;
  color?: string;
}

export const HomeIcon = ({ size = 25, color = "#000" }: P) => (
  <Svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke={color}
    strokeWidth={1.8}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <Path d="M4 10.5 12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5H15v-6H9v6H5.5A1.5 1.5 0 0 1 4 19z" />
  </Svg>
);

export const CalendarIcon = ({ size = 25, color = "#000" }: P) => (
  <Svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke={color}
    strokeWidth={1.8}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <Rect x={3.5} y={5} width={17} height={15} rx={3} />
    <Path d="M3.5 10h17M8 3v4M16 3v4" />
    <Circle cx={8.5} cy={14.5} r={1} fill={color} />
    <Circle cx={12} cy={14.5} r={1} fill={color} />
  </Svg>
);

export const AddIcon = ({ size = 25, color = "#000" }: P) => (
  <Svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke={color}
    strokeWidth={1.8}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <Circle cx={12} cy={12} r={8.5} />
    <Path d="M12 8v8M8 12h8" />
  </Svg>
);

export const SettingsIcon = ({ size = 25, color = "#000" }: P) => (
  <Svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke={color}
    strokeWidth={1.8}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <Circle cx={12} cy={12} r={3} />
    <Path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
  </Svg>
);

export const ChevronDown = ({ size = 20, color = "#000" }: P) => (
  <Svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    stroke={color}
    strokeWidth={2.2}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <Path d="m4 6 4 4 4-4" />
  </Svg>
);

export const ChevronLeft = ({ size = 20, color = "#000" }: P) => (
  <Svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    stroke={color}
    strokeWidth={2.2}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <Path d="M10 3 5 8l5 5" />
  </Svg>
);

export const ChevronRight = ({ size = 20, color = "#000" }: P) => (
  <Svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    stroke={color}
    strokeWidth={2.2}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <Path d="m6 3 5 5-5 5" />
  </Svg>
);

export const CloseIcon = ({ size = 14, color = "#000" }: P) => (
  <Svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    stroke={color}
    strokeWidth={2.2}
    strokeLinecap="round"
  >
    <Path d="M4 4l8 8M12 4l-8 8" />
  </Svg>
);

export const CheckIcon = ({ size = 22, color = "#fff" }: P) => (
  <Svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke={color}
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <Path d="M6 12.5l4 4 8-9" />
  </Svg>
);

export const GlobeIcon = ({ size = 22, color = "#fff" }: P) => (
  <Svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke={color}
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <Circle cx={12} cy={12} r={8} />
    <Path d="M4 12h16M12 4c2.4 2.5 3.4 5.2 3.4 8s-1 5.5-3.4 8c-2.4-2.5-3.4-5.2-3.4-8s1-5.5 3.4-8z" />
  </Svg>
);

export const WarnIcon = ({ size = 15, color = "#000" }: P) => (
  <Svg width={size} height={size} viewBox="0 0 16 16">
    <Path d="M8 1.5 15 14H1z" fill={color} />
    <Path
      d="M8 6v3.6M8 11.4v.4"
      stroke="#fff"
      strokeWidth={1.8}
      strokeLinecap="round"
    />
  </Svg>
);
