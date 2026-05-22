import pacificCoast from "./pacific-coast.json";

export type ArrowStyle = "tick" | "arrow";

export type DimensionStyle = {
  offset_mm: number;
  text_height_mm: number;
  arrow_style: ArrowStyle;
  chain: boolean;
};

export type TagStyle = {
  shape: string;
  prefix: string;
};

export type SheetTemplate = {
  size: string;
  titleblock: {
    logo: string;
    firm_address: string;
  };
  north_arrow: boolean;
};

export type WallFit = {
  tolerance_mm: number;
  min_wall_length_m: number;
  prefer_orthogonal: boolean;
};

export type FirmKB = {
  firm_name: string;
  naming_conventions: {
    sheet_prefix: string;
    dimension_layer: string;
  };
  dimension_styles: {
    exterior: DimensionStyle;
    interior: DimensionStyle;
  };
  tag_styles: {
    door: TagStyle;
    window: TagStyle;
  };
  sheet_template: SheetTemplate;
  wall_fit: WallFit;
};

export function loadPacificCoastKB(): FirmKB {
  return pacificCoast as FirmKB;
}
