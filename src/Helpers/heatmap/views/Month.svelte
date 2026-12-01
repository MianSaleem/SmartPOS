<script>
import Cell from './Cell.svelte';

$: translation = (7 * cellRect - cellGap + monthGap) * index;

let x;
let y;
export let cellGap;
export let cellRadius;
export let cellRect;
export let cellSize;
export let days;
export let fontColor;
export let fontFamily;
export let fontSize;
export let index;
export let monthGap;
export let monthLabelHeight;
export let monthLabels;

const onMouseOver = e => {
  x = e.screenX;
  y = e.screenY;
};
const onMouseOut = () => {
  x = null;
  y = null;
};
</script>

<g transform="{`translate(${translation}, 0)`}">
  {#each days as day}
    <Cell color="{day.color}" date="{day.date}" radius="{cellRadius}" size="{cellSize}" value="{day.value}" on:hover-cell on:leave-cell />
  {/each}
  {#if monthLabelHeight > 0}
    <text alignment-baseline="hanging" fill="{fontColor}" font-family="{fontFamily}" font-size="{fontSize}" x="0" y="0">
      {monthLabels[days[0].date.getMonth()]}
    </text>
  {/if}
</g>
