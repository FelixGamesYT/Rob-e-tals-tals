extends Node
class_name ProceduralMaterials

static func make_noise_texture(base_color: Color, contrast: float = 0.08, size: int = 128) -> ImageTexture:
	var img := Image.create(size, size, false, Image.FORMAT_RGBA8)
	var rng := RandomNumberGenerator.new()
	rng.seed = int(base_color.to_rgba32())
	for y in range(size):
		for x in range(size):
			var n := (rng.randf() - 0.5) * contrast
			var grid := 0.025 if (x % 32 == 0 or y % 32 == 0) else 0.0
			var c := Color(
				clampf(base_color.r + n - grid, 0.0, 1.0),
				clampf(base_color.g + n - grid, 0.0, 1.0),
				clampf(base_color.b + n - grid, 0.0, 1.0),
				1.0
			)
			img.set_pixel(x, y, c)
	img.generate_mipmaps()
	return ImageTexture.create_from_image(img)

static func create_concrete_mat() -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_texture = make_noise_texture(Color(0.18, 0.21, 0.23), 0.09)
	m.roughness = 0.9
	m.metallic = 0.05
	m.uv1_triplanar = true
	return m

static func create_metal_mat() -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_texture = make_noise_texture(Color(0.14, 0.18, 0.22), 0.05)
	m.roughness = 0.42
	m.metallic = 0.72
	return m

static func create_floor_mat() -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_texture = make_noise_texture(Color(0.10, 0.13, 0.15), 0.07)
	m.roughness = 0.78
	m.metallic = 0.18
	m.uv1_triplanar = true
	return m

static func create_industrial_green_mat() -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_texture = make_noise_texture(Color(0.14, 0.21, 0.19), 0.06)
	m.roughness = 0.65
	m.metallic = 0.25
	return m

static func create_emissive_mat(col: Color, energy: float = 2.2) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = col * 0.25
	m.emission_enabled = true
	m.emission = col
	m.emission_energy_multiplier = energy
	return m
