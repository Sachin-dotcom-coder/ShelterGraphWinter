import type { ReactElement } from "react";
import { View } from "react-native";
import { HairlineGrid } from "@/components/ui/HairlineGrid";
import { StatCell } from "@/components/ui/ListRow";

export interface DataGridItem {
  label: string;
  value: string;
  mono?: boolean;
  inverted?: boolean;
  testID?: string;
}

export function DataGrid({
  items,
  columns = 2,
  testID,
}: {
  items: readonly DataGridItem[];
  columns?: number;
  testID?: string;
}): ReactElement {
  return (
    <HairlineGrid columns={columns} testID={testID}>
      {items.map((item, idx) => (
        <View key={`${item.label}-${idx}`}>
          <StatCell
            label={item.label}
            value={item.value}
            mono={item.mono}
            inverted={item.inverted}
            testID={item.testID}
          />
        </View>
      ))}
    </HairlineGrid>
  );
}
