<template>
  <div class="px-2 py-3">
    <!-- Bot Table -->
    <v-data-table-server
      v-model:page="page"
      v-model:items-per-page="perPage"
      :headers="headers"
      :items="bots"
      :items-length="total"
      :loading="loading"
      :items-per-page-options="pageSizeOptions"
      density="compact"
      class="bot-table"
      hover
      @update:options="getBots"
    >
      <!-- Bot Index -->
      <template #item.index="{ item }">
        {{ item.index }}
      </template>

      <!-- Enabled Status -->
      <template #item.enabled="{ item }">
        <v-chip
          :color="item.enabled ? 'success' : 'error'"
          size="small"
          variant="tonal"
        >
          {{ item.enabled ? "启用" : "禁用" }}
        </v-chip>
      </template>

      <!-- Actions -->
      <template #item.actions="{ item }">
        <v-btn
            size="x-small"
            color="primary"
            variant="tonal"
            @click="openPermDialog(item)"
        >
          <v-icon start size="small">mdi-pencil</v-icon>
          编辑
        </v-btn>
      </template>

      <template #bottom></template>
    </v-data-table-server>

    <!-- Edit Dialog -->
    <v-dialog v-model="dialog" max-width="500" persistent>
      <v-card>
        <v-card-title class="text-h6"> 编辑机器人 </v-card-title>

        <v-divider />

        <v-card-text class="pt-4">
          <v-text-field
            v-model="editBot.player_name"
            label="机器人名称"
            variant="outlined"
            density="comfortable"
          />

          <v-switch
            v-model="editBot.enabled"
            :true-value="1"
            :false-value="0"
            label="启用"
            color="success"
            inset
            hide-details
          />
        </v-card-text>

        <v-divider />

        <v-card-actions>
          <v-spacer />

          <v-btn variant="text" :disabled="saving" @click="closeDialog">
            取消
          </v-btn>

          <v-btn
            color="primary"
            variant="flat"
            :loading="saving"
            @click="saveBot"
          >
            保存
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>

<script setup>
import { ref, computed } from "vue";
import { useUserStore } from "../stores/user";
import { useToast } from "vue-toastification";

import { GET_BOT_LIST, EDIT_BOT_LIST } from "../js/api/bot";

const toast = useToast();
const userStore = useUserStore();

const page = ref(1);
const perPage = ref(50);
const total = ref(0);

const bots = ref([]);
const loading = ref(false);

const pageSizeOptions = computed(
  () => userStore.tablePageSize || [10, 20, 50, 100],
);

const headers = [
  {
    title: "序列",
    value: "index",
    width: "100px",
    align: "center",
  },
  {
    title: "机器人名称",
    value: "player_name",
    align: "center",
    width: "170px",
  },
  {
    title: "启用",
    value: "enabled",
    width: "170px",
    align: "center",
  },
  {
    title: "操作",
    value: "actions",
    width: "170px",
    sortable: false,
    align: "center",
  },
  {
    title: "",
    value: "",
    align: "left",
    sortable: false,
  },
];

const dialog = ref(false);
const saving = ref(false);

const editBot = ref({
  Id: null,
  player_name: "",
  enabled: false,
});

const getBots = async () => {
  loading.value = true;

  try {
    const res = await GET_BOT_LIST(page.value, perPage.value);

    if (res.code === 200) {
      bots.value = (res.data || []).map((bot, index) => ({
        ...bot,
        index: (page.value - 1) * perPage.value + index + 1,
      }));

      total.value = Number(res.total ?? res.count ?? res.data?.total ?? 0);
    } else {
      toast.error(res.msg || "获取机器人列表失败");
    }
  } catch (error) {
    console.error("Get bots error:", error);
    toast.error("获取机器人列表失败");

    bots.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
};

const openPermDialog = (item) => {
  editBot.value = {
    ...item,
    enabled: Number(item.enabled),
  };

  dialog.value = true;
};

const closeDialog = () => {
  dialog.value = false;

  editBot.value = {
    Id: null,
    player_name: "",
    enabled: 0,
  };
};

const saveBot = async () => {
  saving.value = true;

  try {
    const payload = {
      Id: editBot.value.Id,
      player_name: editBot.value.player_name,
      enabled: Number(editBot.value.enabled),
    };

    const res = await EDIT_BOT_LIST(payload);

    if (res.code === 200) {
      toast.success("修改成功");

      closeDialog();

      // Refresh table
      await getBots();
    } else {
      toast.error(res.msg || "修改失败");
    }
  } catch (error) {
    console.error("Edit bot error:", error);
    toast.error("修改失败");
  } finally {
    saving.value = false;
  }
};
</script>

<style scoped>
/* Table container */
.bot-table {
  border-radius: 10px;
  overflow: hidden;
  border: 1px solid #e0e0e0;
  background: white;
}

/* Table */
.bot-table :deep(table) {
  border-collapse: collapse;
  width: 80%;
}

/* Header */
.bot-table :deep(thead th) {
  background-color: #f5f6fa;
  color: #333;
  font-size: 14px;
  font-weight: 700;
  height: 48px;
  white-space: nowrap;
  border-bottom: 1px solid #e0e0e0;
}

/* Table body */
.bot-table :deep(tbody td) {
  font-size: 13px;
  color: #444;
  height: 48px;
  border-bottom: 1px solid #eeeeee;
}

/* Row hover */
.bot-table :deep(tbody tr:hover) {
  background-color: #f5f8ff;
}

/* Last row */
.bot-table :deep(tbody tr:last-child td) {
  border-bottom: none;
}

/* Center all columns */
.bot-table :deep(th),
.bot-table :deep(td) {
  text-align: center !important;
}

/* Buttons */
.bot-table :deep(.v-btn) {
  font-size: 12px;
  letter-spacing: 0;
  border-radius: 6px;
}

/* Status chips */
.bot-table :deep(.v-chip) {
  font-weight: 600;
  min-width: 55px;
  justify-content: center;
}
</style>
