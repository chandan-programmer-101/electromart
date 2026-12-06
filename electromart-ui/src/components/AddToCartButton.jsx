import { useState } from "react";
import { ShoppingCart } from "lucide-react";

/**
 * Add to Cart button that switches to Mart amber (#FF9F0A) on hover/click and
 * restores its normal color when the cursor leaves or focus blurs.
 */
const AddToCartButton = ({
  onAdd,
  label,
  iconSize = 13,
  className = "",
  normalClassName = "bg-[#041E42] text-white shadow-sm",
  clickedClassName = "bg-[#FF9F0A] text-[#041E42] border-[#FF9F0A] shadow-md shadow-[#FF9F0A]/30",
}) => {
  const [clicked, setClicked] = useState(false);

  const handleClick = () => {
    setClicked(true);
    onAdd?.();
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      onMouseLeave={() => setClicked(false)}
      onBlur={() => setClicked(false)}
      className={`flex cursor-pointer items-center justify-center font-bold transition-all duration-200 hover:-translate-y-0.5 hover:border-[#FF9F0A] hover:bg-[#FF9F0A] hover:text-[#041E42] hover:shadow-md hover:shadow-[#FF9F0A]/30 active:translate-y-0 active:bg-[#F59E0B] active:text-[#041E42] ${
        clicked ? clickedClassName : normalClassName
      } ${className}`}
    >
      <ShoppingCart size={iconSize} />
      {label}
    </button>
  );
};

export default AddToCartButton;
