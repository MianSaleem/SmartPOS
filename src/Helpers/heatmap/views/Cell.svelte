<script>
import { stringifyDate } from '../utils/date';
import { createEventDispatcher } from 'svelte';

export let color;
export let date;
export let radius;
export let size;
export let value;
export let x = 0;
export let y = 0;

const dispatch = createEventDispatcher();

const onMouseOver = e => {
  let x = e.screenX;
  let y = e.screenY;
  dispatch('hover-cell', { x, y, value, date });
};
const onMouseOut = () => {
  dispatch('leave-cell');
};
</script>

<rect
  role="img"
  aria-label="{stringifyDate(date)}: {value}"
  data-date="{stringifyDate(date)}"
  data-value="{value}"
  fill="{color}"
  height="{size}"
  rx="{radius}"
  width="{size}"
  x="{x}"
  y="{y}"
  class="relative"
  on:mouseover="{onMouseOver}"
  on:mouseout="{onMouseOut}"
  on:focus="{onMouseOver}"
  on:blur="{onMouseOut}"></rect>
