<script setup lang="ts">
import { computed, ref } from 'vue'
import { useStatsStore } from '@/stores/stats'
import { useUserStore } from '@/stores/user'
import { getProgressToNextLevel, getPointsToNextLevel, MAX_LEVEL_POINTS } from '@/utils/points'
import AnimeCard from '@/components/common/AnimeCard.vue'
import AppIcon from '@/components/common/AppIcon.vue'
import StatsCard from '@/components/stats/StatsCard.vue'
import StatsChart from '@/components/stats/StatsChart.vue'
import ProgressRing from '@/components/stats/ProgressRing.vue'
import type { EChartsOption } from 'echarts'

const statsStore = useStatsStore()
const userStore = useUserStore()

const chartType = ref<'week' | 'month' | 'year'>('week')

const user = computed(() => userStore.user)
const level = computed(() => userStore.level)

const totalPointsDisplay = computed(() => {
  const val = user.value?.totalPoints ?? 0
  return Number(val).toFixed(2)
})

const todayEarnedPoints = computed(() => statsStore.todayEarnedPoints)
const todayEarnedPointsDisplay = computed(() => Number(todayEarnedPoints.value).toFixed(2))

const progressPercent = computed(() => {
  const totalPoints = user.value?.totalPoints ?? 0
  return getProgressToNextLevel(totalPoints)
})

const pointsToNext = computed(() => {
  const totalPoints = user.value?.totalPoints ?? 0
  return Math.round(getPointsToNextLevel(totalPoints) * 100) / 100
})

const isMaxLevel = computed(() => {
  return (user.value?.totalPoints ?? 0) >= MAX_LEVEL_POINTS
})

const pointsTrend = computed(() => {
  return statsStore.getPointsTrendData(chartType.value)
})

const pointsChartOption = computed<EChartsOption>(() => {
  const trend = pointsTrend.value
  return {
    tooltip: { 
      trigger: 'axis',
      formatter(params: any) {
        if (!Array.isArray(params) || params.length === 0) return ''
        const p = params[0]
        const val = Number(p.value).toFixed(2)
        return `${p.axisValue}<br/><span style="display:inline-block;margin-right:4px;border-radius:10px;width:10px;height:10px;background-color:#eb6b7f;"></span>${val}`
      }
    },
    grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
    xAxis: {
      type: 'category',
      data: trend.labels,
      axisLine: { lineStyle: { color: '#e0e0e0' } },
      axisLabel: { color: '#666' }
    },
    yAxis: {
      type: 'value',
      axisLine: { show: false },
      splitLine: { lineStyle: { color: '#f0f0f0' } },
      axisLabel: { color: '#666' }
    },
    series: [{
      data: trend.values,
      type: 'line',
      smooth: true,
      lineStyle: { color: '#eb6b7f', width: 3 },
      areaStyle: {
        color: {
          type: 'linear',
          x: 0, y: 0, x2: 0, y2: 1,
          colorStops: [
            { offset: 0, color: 'rgba(235, 107, 127, 0.3)' },
            { offset: 1, color: 'rgba(235, 107, 127, 0.05)' }
          ]
        }
      },
      itemStyle: { color: '#eb6b7f' }
    }]
  }
})

const categoryChartOption = computed<EChartsOption>(() => ({
  tooltip: { trigger: 'item' },
  series: [{
    type: 'pie',
    radius: ['40%', '70%'],
    avoidLabelOverlap: false,
    itemStyle: {
      borderRadius: 10,
      borderColor: '#fff',
      borderWidth: 2
    },
    label: { show: false },
    emphasis: {
      label: { show: true, fontSize: 14, fontWeight: 'bold' }
    },
    labelLine: { show: false },
    data: [
      { value: statsStore.categoryDistribution['cat-input'] || 0, name: '知识输入', itemStyle: { color: '#3c70a6' } },
      { value: statsStore.categoryDistribution['cat-self'] || 0, name: '自我管理', itemStyle: { color: '#9b59b6' } },
      { value: statsStore.categoryDistribution['cat-health'] || 0, name: '健康维持', itemStyle: { color: '#e74c3c' } },
      { value: statsStore.categoryDistribution['cat-output'] || 0, name: '产出创造', itemStyle: { color: '#f39c12' } },
      { value: statsStore.categoryDistribution['cat-life'] || 0, name: '生活杂项', itemStyle: { color: '#1abc9c' } }
    ]
  }]
}))
</script>

<template>
  <div class="stats-view">
    <div class="view-header">
      <h1 class="view-title">
        <AppIcon name="stats" :size="24" class="title-icon" />
        数据统计
      </h1>
    </div>
    
    <div class="stats-content">
      <div class="stats-overview">
        <StatsCard 
          title="今日完成率" 
          :value="`${statsStore.todayCompletedRate}%`"
          icon="check"
        />
        <StatsCard 
          title="累计积分" 
          :value="totalPointsDisplay"
          icon="star"
          :trend="todayEarnedPoints > 0 ? 'up' : 'stable'"
          :trend-value="todayEarnedPoints > 0 ? `+${todayEarnedPointsDisplay} 今日` : '今日暂无'"
        />
        <StatsCard 
          title="当前等级" 
          :value="`Lv.${level.level}`"
          icon="trophy"
        />
        <StatsCard 
          title="累计任务" 
          :value="statsStore.totalTasks"
          icon="task"
        />
      </div>
      
      <div class="stats-charts">
        <AnimeCard class="chart-card">
          <div class="chart-header">
            <h3 class="chart-title">积分趋势</h3>
            <div class="chart-tabs">
              <button 
                v-for="t in ['week', 'month', 'year']" 
                :key="t"
                class="chart-tab"
                :class="{ active: chartType === t }"
                @click="chartType = t as any"
              >
                {{ t === 'week' ? '周' : t === 'month' ? '月' : '年' }}
              </button>
            </div>
          </div>
          <StatsChart :option="pointsChartOption" height="280px" />
        </AnimeCard>
        
        <AnimeCard class="chart-card">
          <h3 class="chart-title">任务分类</h3>
          <StatsChart :option="categoryChartOption" height="280px" />
        </AnimeCard>
      </div>
      
      <div class="stats-progress">
        <AnimeCard class="progress-card">
          <h3 class="card-title">等级进度</h3>
          <div class="progress-content">
            <ProgressRing :progress="progressPercent" />
            <div class="progress-info">
              <span class="level-title">{{ level.title }}</span>
              <span v-if="isMaxLevel" class="level-points">已达到最高等级！</span>
              <span v-else class="level-points">距离下一级还需 {{ pointsToNext }} 积分</span>
            </div>
          </div>
        </AnimeCard>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
@use '@/assets/styles/variables' as *;

.stats-view {
  height: 100%;
  overflow-y: auto;
}

.view-header {
  margin-bottom: $spacing-lg;
}

.view-title {
  font-size: 24px;
  font-weight: 600;
  color: $gray-800;
  margin: 0;
  display: flex;
  align-items: center;
  gap: $spacing-sm;
}

.title-icon {
  flex-shrink: 0;
}

.stats-overview {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: $spacing-md;
  margin-bottom: $spacing-lg;
}

.stats-charts {
  display: grid;
  grid-template-columns: 2fr 1fr;
  gap: $spacing-lg;
  margin-bottom: $spacing-lg;
}

.chart-card {
  padding: $spacing-lg;
}

.chart-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: $spacing-md;
}

.chart-title {
  font-size: $font-size-lg;
  font-weight: 600;
  color: $gray-700;
  margin: 0;
}

.chart-tabs {
  display: flex;
  gap: $spacing-xs;
}

.chart-tab {
  padding: $spacing-xs $spacing-sm;
  background: rgba(255, 255, 255, 0.4);
  border: none;
  border-radius: $border-radius-sm;
  cursor: pointer;
  color: $gray-600;
  transition: $transition-fast;
  
  &.active {
    background: $sakura;
    color: white;
  }
}

.progress-card {
  padding: $spacing-lg;
}

.card-title {
  font-size: $font-size-lg;
  font-weight: 600;
  color: $gray-700;
  margin: 0 0 $spacing-md;
}

.progress-content {
  display: flex;
  align-items: center;
  gap: $spacing-xl;
}

.progress-info {
  display: flex;
  flex-direction: column;
  gap: $spacing-xs;
}

.level-title {
  font-size: $font-size-xl;
  font-weight: 600;
  color: $gray-800;
}

.level-points {
  font-size: $font-size-sm;
  color: $gray-500;
}
</style>
