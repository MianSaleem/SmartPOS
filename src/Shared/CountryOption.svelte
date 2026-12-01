<script>
export const item = undefined;
export const isActive = false;
export const isFirst = false;
export const isHover = false;
export const filterText = undefined;
export const isSelectable = undefined;
export const getOptionLabel = undefined;

let itemClasses = '';

$: {
  const classes = [];
  if (isActive) {
    classes.push('bg-primary-600 text-dark-100');
  }
  if (isHover) {
    classes.push('bg-primary-600 text-dark-100');
  }
  itemClasses = classes.join(' ');
}
</script>

<div class="flex items-center px-4 text-dark-700 dark:text-dark-300 h-10 leading-10 {itemClasses}">
  <span class="text-2xl mr-3">{item.emoji}</span>
  {item.name}
</div>
