class Boss
  attr_reader :name, :taunts
  attr_accessor :health

  def initialize(name, health: 100, taunts: [])
    @name = name
    @health = health
    @taunts = taunts
  end

  def take_damage(amount)
    @health -= amount
    @health = 0 if @health < 0
  end

  def taunt
    taunts.empty? ? nil : taunts.sample
  end
end
