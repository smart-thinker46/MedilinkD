import React from "react";
import { RecordDetailModal, type SelectedRecordData } from "../layout/RecordDetailModal";

export function InlineRecordInspector({
  record,
  onClose,
}: {
  record: SelectedRecordData;
  onClose: () => void;
}) {
  return <RecordDetailModal record={record} onClose={onClose} inline />;
}
