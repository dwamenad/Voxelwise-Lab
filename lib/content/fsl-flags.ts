export const fslFlags: Record<string, Record<string, string>> = {
  flirt: {
    "-in": "The moving 3D NIfTI image to register.",
    "-ref": "The fixed 3D reference image. It defines the output grid.",
    "-omat": "Write the affine transform to this .mat file.",
    "-out": "Write the resampled image to this output filename.",
    "-dof": "Degrees of freedom. Six permits rigid motion, while twelve also permits scale and shear.",
    "-init": "Read an initial affine transform from a .mat file.",
    "-interp": "Choose interpolation. Use nearest-neighbour when resampling discrete labels.",
  },
  fnirt: {
    "--in": "The moving structural image.",
    "--ref": "The fixed 3D target image that defines the reference grid.",
    "--aff": "Initial affine registration, typically from FLIRT.",
    "--cout": "Output warp coefficients for use with applywarp.",
  },
  fslmaths: {
    "-thr": "Set values below this threshold to zero. Confirm the units of the input image.",
    "-uthr": "Set values above this threshold to zero.",
    "-bin": "Set positive voxels to one and other voxels to zero.",
    "-mas": "Apply a mask on the same voxel grid. Check alignment in FSLEyes.",
    "-kernel": "Choose a kernel shape and size. A sphere takes a radius in millimeters.",
    "-fmean": "Apply mean filtering with the current kernel.",
    "-roi": "Keep a voxel-indexed region and zero the rest. Supply start and size for x, y, z, and time.",
    "-s": "Smooth using a Gaussian standard deviation in millimeters.",
    "-Tmean": "Average over the time dimension to produce a 3D image.",
  },
  fslstats: {
    "-R": "Report the minimum and maximum voxel values.",
    "-r": "Report the robust intensity range.",
    "-k": "Restrict subsequent measurements to the supplied mask on the same grid.",
    "-M": "Report the mean of nonzero voxel values.",
    "-V": "Report the number of nonzero voxels and their volume in cubic millimeters.",
  },
  bet: {
    "-f": "Set the fractional intensity threshold. Smaller values generally retain more tissue.",
    "-m": "Save a binary brain mask alongside the extracted image.",
    "-R": "Use robust center estimation, helpful when the image includes substantial neck tissue.",
  },
  fslmeants: {
    "-i": "Input 4D NIfTI time series.",
    "-m": "Mask on the same voxel grid as the input.",
    "-o": "Write the mean time series to this text file.",
  },
  epi_reg: {
    "--epi": "The example functional EPI image.",
    "--t1": "The full-head structural T1 image.",
    "--t1brain": "The brain-extracted T1 image in the same structural space.",
    "--out": "The output basename for images and transforms.",
  },
  melodic: {
    "-i": "The input fMRI time series.",
    "-o": "The output directory for decomposition results.",
    "--tr": "The repetition time in seconds.",
  },
};

export function commandFlags(command: string, breakdown: { token: string; meaning: string }[] = []) {
  const flags = new Map<string, string>();
  for (const line of command.split("\n")) {
    const tool = line.trimStart().split(/\s+/, 1)[0];
    for (const [flag, meaning] of Object.entries(fslFlags[tool] ?? {})) {
      if (line.trim().split(/\s+/).some((word) => word === flag || word.startsWith(flag + "="))) flags.set(flag, meaning);
    }
  }
  for (const { token, meaning } of breakdown) flags.set(token, meaning);
  return flags;
}

export const fslCommandReference = [
  { name: "fslmaths", summary: "Apply image arithmetic, thresholding, and mask operations.", example: "fslmaths zstat1.nii.gz -thr 2.3 -bin mask.nii.gz" },
  { name: "flirt", summary: "Estimate a linear registration and resample the moving image.", example: "flirt -in moving.nii.gz -ref fixed.nii.gz -omat moving2fixed.mat" },
  { name: "fnirt", summary: "Estimate a nonlinear warp from a structural image to a reference.", example: "fnirt --in=highres.nii.gz --aff=highres2standard.mat --cout=warp --config=T1_2_MNI152_2mm" },
  { name: "feat", summary: "Run an existing fMRI analysis design from a saved .fsf configuration.", example: "feat design.fsf" },
  { name: "melodic", summary: "Estimate independent spatial components and their time courses.", example: "melodic -i filtered_func_data.nii.gz -o melodic_output --tr=2.0 --report" },
  { name: "fslstats", summary: "Measure image intensities, voxel counts, and volumes.", example: "fslstats image.nii.gz -k mask.nii.gz -M" },
];

export function commandReferenceAnchor(name: string, flag = "") {
  return `fsl-${name}${flag ? `-${flag.replace(/^-+/, "")}` : ""}`;
}
